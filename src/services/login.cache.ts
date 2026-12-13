import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "redis";
import { logger, serverConfig } from "../config";

const ttlSeconds = 60;
const client = serverConfig.REDIS_URL ? createClient({
    url: serverConfig.REDIS_URL,
    RESP: 2,
    disableOfflineQueue: true,
    socket: { connectTimeout: 1000 },
    commandOptions: { timeout: 150, rejectInFlight: true }
}) : undefined;

let loggedError = false;
client?.on("error", () => {
    if (!loggedError) logger.warn("Login cache unavailable. Using PostgreSQL.");
    loggedError = true;
});
client?.on("ready", () => { loggedError = false; });

function getReadyClient() {
    if (client && !client.isOpen) {
        void client.connect().catch(() => undefined);
    }
    return client?.isReady ? client : undefined;
}

type LoginProof = {
    userId: number;
    passwordDigest: string;
};

export function loginProofKey(secret: string, email: string, password: string) {
    const digest = createHmac("sha256", secret)
        .update(JSON.stringify(["login-cache-key-v1", email, password]))
        .digest("hex");
    return "user-management:login:v1:" + digest;
}

function signProof(secret: string, key: string, payload: string) {
    return createHmac("sha256", secret)
        .update(JSON.stringify(["login-cache-value-v1", key, payload]))
        .digest();
}

export async function readLoginProof(secret: string, key: string): Promise<LoginProof | null> {
    try {
        const value = await getReadyClient()?.get(key);
        const match = value?.match(/^([1-9][0-9]{0,9}):([a-f0-9]{64}):([a-f0-9]{64})$/);
        if (!match) return null;
        const [, userId, passwordDigest, signature] = match;
        if (!timingSafeEqual(signProof(secret, key, userId + ":" + passwordDigest), Buffer.from(signature, "hex"))) {
            return null;
        }
        return { userId: Number(userId), passwordDigest };
    } catch {
        return null;
    }
}

export async function cacheLoginProof(secret: string, key: string, proof: LoginProof) {
    const payload = proof.userId + ":" + proof.passwordDigest;
    const signature = signProof(secret, key, payload).toString("hex");
    try {
        await getReadyClient()?.set(key, payload + ":" + signature, { expiration: { type: "EX", value: ttlSeconds } });
    } catch {
        // Authentication already succeeded. The cache is optional.
    }
}
