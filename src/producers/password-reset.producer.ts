import { createHmac, randomUUID } from "node:crypto";
import { Queue } from "bullmq";
import IORedis from "ioredis";
import { logger, passwordResetQueueName, serverConfig } from "../config";
import type { PasswordResetJob } from "../config";
import { AppError, TooManyRequest } from "../utils/errors";

let producer: ReturnType<typeof createProducer> | undefined;

function createProducer(url: string) {
    const redis = new IORedis(url, {
        protocol: 2,
        disableClientInfo: true,
        lazyConnect: true,
        enableOfflineQueue: false,
        maxRetriesPerRequest: 1,
        connectTimeout: 5000,
        commandTimeout: 5000
    });
    let connectionReason = "unknown";
    redis.on("error", error => {
        const reason = queueFailureReason(error);
        if (reason !== "unknown") connectionReason = reason;
    });
    redis.on("ready", () => { connectionReason = "unknown"; });

    const ready = redis.connect().then(() => ({ ok: true } as const), (error: unknown) => ({ ok: false, error } as const));
    const queue = new Queue<PasswordResetJob>(passwordResetQueueName, { connection: redis });
    queue.on("error", () => undefined);
    return { redis, queue, ready, getConnectionReason: () => connectionReason };
}

function requestKey(kind: "email" | "ip", value: string) {
    return createHmac("sha256", serverConfig.JWT_SECRET)
        .update(JSON.stringify(["password-reset-request", kind, value]))
        .digest("hex");
}

function queueFailureReason(error: unknown) {
    if (!(error instanceof Error)) return "unknown";
    const message = error.message;
    if (message === "QUEUE_REDIS_URL is missing.") return "queue-redis-url-missing";
    if (message === "JWT_SECRET is missing.") return "jwt-secret-missing";
    if (message === "Invalid Redis protocol.") return "redis-url-wrong-protocol";
    if (error instanceof TypeError && "code" in error && error.code === "ERR_INVALID_URL") return "redis-url-malformed";
    if (error instanceof URIError) return "redis-url-credential-encoding";
    if (/WRONGPASS|NOAUTH|authentication|invalid password|invalid username/i.test(message)) return "redis-authentication";
    if (/connection is closed|socket closed/i.test(message)) return "redis-connection-closed";
    if (/quota|request limit|max.*requests/i.test(message)) return "redis-quota";
    if (/timeout|ETIMEDOUT/i.test(message)) return "redis-timeout";
    if (/certificate|TLS|SSL/i.test(message)) return "redis-tls";
    if (/ENOTFOUND|EAI_AGAIN|ECONNREFUSED/i.test(message)) return "redis-unreachable";
    if (/NOPERM|unsupported|unknown command/i.test(message)) return "redis-command-unavailable";
    return "unknown";
}

export async function enqueuePasswordReset(email: string, ip: string) {
    let phase = "configuration";
    try {
        const url = process.env.QUEUE_REDIS_URL?.trim();
        if (!url) throw new Error("QUEUE_REDIS_URL is missing.");
        if (!serverConfig.JWT_SECRET.trim()) throw new Error("JWT_SECRET is missing.");
        if (!["redis:", "rediss:"].includes(new URL(url).protocol)) throw new Error("Invalid Redis protocol.");

        phase = "connection";
        const { redis, queue, ready } = producer ??= createProducer(url);
        const initialConnection = await ready;
        if (redis.status !== "ready" && !initialConnection.ok) throw initialConnection.error;

        phase = "rate-limit";

        const ipLimitKey = "user-management:password-reset:ip:" + requestKey("ip", ip);
        const [count, retryAfter] = await redis.eval(`
            local count = redis.call("INCR", KEYS[1])
            if count == 1 then redis.call("EXPIRE", KEYS[1], 900) end
            return {count, redis.call("TTL", KEYS[1])}
        `, 1, ipLimitKey) as [number, number];

        if (count > 10) {
            throw new TooManyRequest("Too many password reset requests. Please try again later.", Math.max(1, retryAfter));
        }

        phase = "enqueue";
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
        const reportedReason = queueFailureReason(error);
        const connectionReason = phase === "connection" ? producer?.getConnectionReason() : undefined;
        logger.warn("Password reset queue unavailable", {
            phase,
            reason: connectionReason && connectionReason !== "unknown" ? connectionReason : reportedReason
        });
        throw new AppError(503, "PASSWORD_RESET_UNAVAILABLE", "Password reset is temporarily unavailable.");
    }
}
