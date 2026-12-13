import type { RequestHandler } from "express";
import type { PermissionCode } from "../generated/prisma/client";
import { ForbiddenError, UnauthorizedError } from "../utils/errors";

export const authorize = (permission: PermissionCode): RequestHandler => {
    return (req, _res, next) => {
        if (!req.user) {
            next(new UnauthorizedError("Sign in to continue."));
            return;
        }

        if (!req.permissions?.includes(permission)) {
            next(new ForbiddenError("Your role does not have permission to perform this action."));
            return;
        }

        next();
    };
};
