import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { serverConfig } from "../config";
import { UserRepository } from "../repositories";
import {
    UnauthorizedError,
    ForbiddenError
} from "../utils/errors";

const userRepository = new UserRepository();

export const authenticate = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        // 1. Extract token from cookie
        const token = req.cookies?.accessToken;

        if (!token) {
            throw new UnauthorizedError(
                "Authentication required"
            );
        }

        // 2. Verify JWT
        const decoded = jwt.verify(
            token,
            serverConfig.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        // 3. Validate token payload
        if (
            typeof decoded === "string" ||
            !Number.isInteger(decoded.userId) ||
            (decoded.sessionId !== undefined && (
                typeof decoded.sessionId !== "string" ||
                !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(decoded.sessionId)
            ))
        ) {
            throw new UnauthorizedError(
                "Invalid access token"
            );
        }

        // 4. Find user in database
        const user = await userRepository.findById(
            decoded.userId,
            decoded.sessionId
        );

        if (!user) {
            throw new UnauthorizedError(
                "Your session has ended. Sign in again."
            );
        }

        const passwordChanged = user.passwordChangedAt &&
            (typeof decoded.iat !== "number" || decoded.iat * 1000 <= user.passwordChangedAt.getTime());
        if (!decoded.sessionId && (user.sessionsRevokedAt || passwordChanged)) {
            throw new UnauthorizedError("Your session has ended. Sign in again.");
        }

        // 5. Check account status
        if (!user.isActive) {
            throw new ForbiddenError(
                "Account is inactive"
            );
        }

        // 6. Attach user to request
        req.user = {
            id: user.id,
            email: user.email,
            role: user.role
        };

        req.permissions = user.accessRole.permissions.map(grant => grant.permissionCode);
        next();

    } catch (error) {

        if (error instanceof jwt.TokenExpiredError) {
            return next(
                new UnauthorizedError("Access token expired")
            );
        }

        if (error instanceof jwt.JsonWebTokenError) {
            return next(
                new UnauthorizedError("Invalid access token")
            );
        }

        next(error);
    }
};

