import { createHmac, randomUUID } from "node:crypto";
import { Queue } from "bullmq";
import IORedis from "ioredis";
import { passwordResetQueueName, serverConfig } from "../config";
import type { PasswordResetJob } from "../config";
import { AppError, TooManyRequest } from "../utils/errors";

let producer: ReturnType<typeof createProducer> | undefined;

function createProducer(url: string) {
    const redis = new IORedis(url, {
        lazyConnect: true,
        enableOfflineQueue: false,
        maxRetriesPerRequest: 1,
        connectTimeout: 1000,
        commandTimeout: 1500
    });
    redis.on("error", () => undefined);

    const ready = redis.connect().catch(() => undefined);
    const queue = new Queue<PasswordResetJob>(passwordResetQueueName, { connection: redis });
    queue.on("error", () => undefined);
    return { redis, queue, ready };
}

function requestKey(kind: "email" | "ip", value: string) {
    return createHmac("sha256", serverConfig.JWT_SECRET)
        .update(JSON.stringify(["password-reset-request", kind, value]))
        .digest("hex");
}

export async function enqueuePasswordReset(email: string, ip: string) {
    try {
        const url = process.env.QUEUE_REDIS_URL;
        if (!url || !serverConfig.JWT_SECRET) throw new Error("Password reset queue is not configured.");
        const { redis, queue, ready } = producer ??= createProducer(url);
        await ready;

        const ipLimitKey = "user-management:password-reset:ip:" + requestKey("ip", ip);
        const [count, retryAfter] = await redis.eval(`
            local count = redis.call("INCR", KEYS[1])
            if count == 1 then redis.call("EXPIRE", KEYS[1], 900) end
            return {count, redis.call("TTL", KEYS[1])}
        `, 1, ipLimitKey) as [number, number];

        if (count > 10) {
            throw new TooManyRequest("Too many password reset requests. Please try again later.", Math.max(1, retryAfter));
        }

        await queue.add("send-reset-email", { email }, {
            jobId: randomUUID(),
            deduplication: { id: requestKey("email", email), ttl: 60_000 },
            attempts: 3,
            backoff: { type: "exponential", delay: 3000 },
            removeOnComplete: true,
            removeOnFail: { age: 900, count: 1000 }
        });
    } catch (error) {
        if (error instanceof TooManyRequest) throw error;
        throw new AppError(503, "PASSWORD_RESET_UNAVAILABLE", "Password reset is temporarily unavailable.");
    }
}
