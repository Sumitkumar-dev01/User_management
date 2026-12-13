import { TooManyRequest, UnauthorizedError } from "../utils/errors";

const maxFailures = 5;
const windowMs = 15 * 60 * 1000;

type LoginWindow = {
    expiresAt: number;
    failures: number;
    pending: number;
};

const windowsByIp = new Map<string, LoginWindow>();

setInterval(() => {
    const now = Date.now();
    for (const [ip, window] of windowsByIp) {
        if (window.expiresAt <= now) windowsByIp.delete(ip);
    }
}, windowMs).unref();

export async function limitLoginAttempts<T>(ip: string, attempt: () => Promise<T>): Promise<T> {
    const now = Date.now();
    let window = windowsByIp.get(ip);
    if (!window || window.expiresAt <= now) {
        window = { expiresAt: now + windowMs, failures: 0, pending: 0 };
        windowsByIp.set(ip, window);
    }

    if (window.failures + window.pending >= maxFailures) {
        const retryAfter = window.failures >= maxFailures
            ? Math.ceil((window.expiresAt - now) / 1000)
            : 1;
        throw new TooManyRequest("Too many login attempts. Please try again later.", retryAfter);
    }

    // Reserve a slot before checking credentials so parallel requests share the same limit.
    window.pending++;
    try {
        return await attempt();
    } catch (error) {
        if (error instanceof UnauthorizedError) window.failures++;
        throw error;
    } finally {
        window.pending--;
        if (window.failures === 0 && window.pending === 0 && windowsByIp.get(ip) === window) {
            windowsByIp.delete(ip);
        }
    }
}
