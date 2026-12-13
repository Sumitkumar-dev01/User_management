import nodemailer from "nodemailer";
import { logger, serverConfig } from "./config";
import { startPasswordResetWorker } from "./consumers";
import { prisma } from "./prisma";
import { passwordResetEmail } from "./templates";

const { QUEUE_REDIS_URL, SMTP_HOST, SMTP_USER, SMTP_PASSWORD, SMTP_FROM } = process.env;
const port = Number(process.env.SMTP_PORT || 587);

if (!QUEUE_REDIS_URL || !SMTP_HOST || !SMTP_USER || !SMTP_PASSWORD || !SMTP_FROM ||
    !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Configure QUEUE_REDIS_URL and SMTP settings before starting the password reset worker.");
}

const secure = port === 465;
const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure,
    requireTLS: !secure,
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000
});

const page = new URL(process.env.RESET_PASSWORD_URL || "/reset-password", serverConfig.FRONTEND_URL);
if (page.protocol !== "https:" && page.protocol !== "http:") {
    throw new Error("RESET_PASSWORD_URL must use HTTP or HTTPS.");
}

const consumer = startPasswordResetWorker(QUEUE_REDIS_URL, page, async (recipient, link) => {
    try {
        await transport.sendMail({
            from: SMTP_FROM,
            to: recipient,
            ...passwordResetEmail(link)
        });
    } catch {
        throw new Error("Password reset email delivery failed.");
    }
});

logger.info("Password reset worker started.");

async function shutdown() {
    await consumer.close();
    transport.close();
    await prisma.$disconnect();
}

process.once("SIGINT", () => { void shutdown(); });
process.once("SIGTERM", () => { void shutdown(); });
