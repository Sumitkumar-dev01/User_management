import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { serverConfig } from "../config";
import { UserRepository } from "../repositories/user.repository";
import {
    UnauthorizedError,
    ForbiddenError
} from "../utils/errors/app.error";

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
            !Number.isInteger(decoded.userId)
        ) {
            throw new UnauthorizedError(
                "Invalid access token"
            );
        }

        // 4. Find user in database
        const user = await userRepository.findById(
            decoded.userId
        );

        if (!user) {
            throw new UnauthorizedError(
                "User not found"
            );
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