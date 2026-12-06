import { Request, Response, NextFunction } from "express";
import type { Role } from "../generated/prisma/client";
import {
    UnauthorizedError,
    ForbiddenError
} from "../utils/errors/app.error";

export const authorize = (...allowedRoles: Role[]) => {

    return (
        req: Request,
        res: Response,
        next: NextFunction
    ) => {

        if (!req.user) {
            return next(
                new UnauthorizedError("Authentication required")
            );
        }

        if (!allowedRoles.includes(req.user.role)) {
            return next(
                new ForbiddenError("Access denied")
            );
        }

        next();
    };
};