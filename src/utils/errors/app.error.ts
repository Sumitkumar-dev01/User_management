export class AppError extends Error {
    constructor(
        public readonly statusCode: number,
        public readonly code: string,
        message: string
    ) {
        super(message);
        this.name = new.target.name;
    }
}

export class InternalServerError extends AppError {
    constructor(message: string) {
        super(500, "INTERNAL_SERVER_ERROR", message);
    }
}

export class BadRequestError extends AppError {
    constructor(message: string) {
        super(400, "BAD_REQUEST", message);
    }
}

export class NotFoundError extends AppError {
    constructor(message: string) {
        super(404, "NOT_FOUND", message);
    }
}

export class UnauthorizedError extends AppError {
    constructor(message: string) {
        super(401, "UNAUTHORIZED", message);
    }
}

export class ForbiddenError extends AppError {
    constructor(message: string) {
        super(403, "FORBIDDEN", message);
    }
}

export class ConflictError extends AppError {
    constructor(message: string) {
        super(409, "CONFLICT", message);
    }
}

export class NotImplementedError extends AppError {
    constructor(message: string) {
        super(501, "NOT_IMPLEMENTED", message);
    }
}

export class TooManyRequest extends AppError {
    constructor(message: string, public readonly retryAfterSeconds?: number) {
        super(429, "TOO_MANY_REQUESTS", message);
    }
}
