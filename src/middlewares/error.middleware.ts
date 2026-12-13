import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { logger } from "../config";
import { Prisma } from "../generated/prisma/client";
import { AppError, ConflictError, NotFoundError, TooManyRequest } from "../utils/errors";

export const notFoundHandler: RequestHandler = (_req, _res, next) => {
    next(new NotFoundError("This API endpoint does not exist."));
};

export const errorHandler: ErrorRequestHandler = (error: unknown, req, res, next) => {
    if (res.headersSent) {
        next(error);
        return;
    }

    if (error instanceof ZodError) {
        const errors = error.issues.map(issue => ({
            field: issue.path.length ? issue.path.join(".") : null,
            message: issue.message
        }));

        res.status(400).json({
            success: false,
            code: "VALIDATION_ERROR",
            message: errors[0]?.message ?? "Check the values you entered.",
            errors
        });
        return;
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        const target = error.meta?.target;
        const message = Array.isArray(target) && target.includes("email")
            ? "An account with this email already exists."
            : "A record with these details already exists.";
        error = new ConflictError(message);
    }

    if (error instanceof AppError && error.statusCode < 500) {
        if (error instanceof TooManyRequest && error.retryAfterSeconds !== undefined) {
            res.setHeader("Retry-After", String(error.retryAfterSeconds));
        }
        res.status(error.statusCode).json({
            success: false,
            code: error.code,
            message: error.message
        });
        return;
    }

    if (error instanceof Error && "type" in error) {
        if (error.type === "entity.parse.failed") {
            res.status(400).json({
                success: false,
                code: "INVALID_JSON",
                message: "The request body must contain valid JSON."
            });
            return;
        }

        if (error.type === "entity.too.large") {
            res.status(413).json({
                success: false,
                code: "PAYLOAD_TOO_LARGE",
                message: "The request body is too large."
            });
            return;
        }
    }

    const statusCode = error instanceof AppError ? error.statusCode : 500;
    logger.error("Request failed", {
        method: req.method,
        statusCode,
        errorName: error instanceof Error ? error.name : typeof error,
        errorMessage: error instanceof Error ? error.message : undefined,
        stack: error instanceof Error ? error.stack : undefined
    });

    res.status(statusCode).json({
        success: false,
        code: error instanceof AppError ? error.code : "INTERNAL_SERVER_ERROR",
        message: "Something went wrong on the server. Please try again later."
    });
};
