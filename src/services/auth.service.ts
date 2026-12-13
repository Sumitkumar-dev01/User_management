import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cacheLoginProof, loginProofKey, readLoginProof } from "./login.cache";
import { RefreshSessionRepository, UserRepository } from "../repositories";
import { serverConfig } from "../config";
import type { Role } from "../generated/prisma/client";
import { ForbiddenError, InternalServerError, UnauthorizedError } from "../utils/errors";

const users = new UserRepository();
const sessions = new RefreshSessionRepository();

export const accessTokenLifetimeSeconds = 15 * 60;
const sessionLifetimeMs = 7 * 24 * 60 * 60 * 1000;
const refreshTokenPattern = /^[A-Za-z0-9_-]{43}$/;

function digest(token: string) {
    return createHash("sha256").update(token).digest("hex");
}

function isRefreshToken(token: unknown): token is string {
    return typeof token === "string" && refreshTokenPattern.test(token);
}

function jwtSecret() {
    if (!serverConfig.JWT_SECRET) throw new InternalServerError("JWT configuration missing");
    return serverConfig.JWT_SECRET;
}

function issueAccessToken(userId: number, role: Role, sessionId: string, secret: string) {
    return jwt.sign({ userId, role, sessionId }, secret, {
        algorithm: "HS256",
        expiresIn: accessTokenLifetimeSeconds
    });
}

export class AuthService {
    async login(email: string, password: string) {
        const secret = jwtSecret();
        const key = loginProofKey(secret, email, password);
        const refreshToken = randomBytes(32).toString("base64url");
        const refreshDigest = digest(refreshToken);
        const refreshExpiresAt = new Date(Date.now() + sessionLifetimeMs);

        const cached = await readLoginProof(secret, key);
        let result = cached && await sessions.createForCredentials(
            cached.userId, email, cached.passwordDigest, refreshDigest, refreshExpiresAt
        );

        if (!result) {
            const user = await users.findByEmail(email);
            if (!user || !await bcrypt.compare(password, user.password)) {
                throw new UnauthorizedError("Invalid email or password");
            }
            if (!user.isActive) throw new ForbiddenError("Account is inactive");

            const passwordDigest = digest(user.password);
            result = await sessions.createForCredentials(
                user.id, email, passwordDigest, refreshDigest, refreshExpiresAt
            );
            if (!result) throw new UnauthorizedError("Invalid email or password");

            await cacheLoginProof(secret, key, { userId: user.id, passwordDigest });
        }

        return {
            accessToken: issueAccessToken(result.user.id, result.user.role, result.session.id, secret),
            refreshToken,
            refreshExpiresAt,
            user: result.user
        };
    }

    async refresh(token: unknown) {
        if (!isRefreshToken(token)) throw new UnauthorizedError("Sign in to continue.");

        const secret = jwtSecret();
        const refreshToken = randomBytes(32).toString("base64url");
        const session = await sessions.rotate(digest(token), digest(refreshToken));
        if (!session) throw new UnauthorizedError("Your session has ended. Sign in again.");

        return {
            accessToken: issueAccessToken(session.user.id, session.user.role, session.id, secret),
            refreshToken,
            refreshExpiresAt: session.expiresAt
        };
    }

    async logout(token: unknown) {
        if (isRefreshToken(token)) await sessions.revoke(digest(token));
    }
}
