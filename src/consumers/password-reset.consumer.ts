import { createHmac } from "node:crypto";
import { Worker } from "bullmq";
import IORedis from "ioredis";
import { logger, passwordResetLifetimeMs, passwordResetQueueName, serverConfig } from "../config";
import type { PasswordResetJob } from "../config";
import { PasswordResetRepository, passwordResetDigest } from "../repositories";

type SendResetEmail = (recipient: string, resetUrl: string) => Promise<void>;

export function startPasswordResetWorker(url: string, resetPage: URL, sendEmail: SendResetEmail) {
    if (!serverConfig.JWT_SECRET) throw new Error("JWT_SECRET is required by the password reset worker.");

    const redis = new IORedis(url, {
        protocol: 2,
        disableClientInfo: true,
        maxRetriesPerRequest: null
    });
    redis.on("error", () => undefined);
    const repository = new PasswordResetRepository();

    const worker = new Worker<PasswordResetJob>(passwordResetQueueName, async job => {
        const expiresAt = new Date(job.timestamp + passwordResetLifetimeMs);
        if (expiresAt <= new Date()) return;

        // Retries reuse the same link while the raw token stays out of Redis and PostgreSQL.
        const token = createHmac("sha256", serverConfig.JWT_SECRET)
            .update(JSON.stringify(["password-reset-token-v1", job.id, job.data.email]))
            .digest("base64url");
        const ticket = await repository.prepare(passwordResetDigest(token), job.data.email, expiresAt);
        if (!ticket) return;

        const link = new URL(resetPage);
        link.hash = new URLSearchParams({ token }).toString();
        await sendEmail(ticket.email, link.toString());
    }, { connection: redis, concurrency: 2 });

    worker.on("error", () => logger.error("Password reset worker connection error."));
    worker.on("failed", job => logger.warn("Password reset job failed.", {
        jobId: job?.id,
        attemptsMade: job?.attemptsMade
    }));

    return {
        worker,
        async close() {
            await worker.close();
            redis.disconnect();
        }
    };
}
