import type { RequestHandler } from "express";
import type { AnyZodObject } from "zod";

export const validateRequestBody = (schema: AnyZodObject): RequestHandler => {
    return async (req, _res, next) => {
        req.body = await schema.parseAsync(req.body ?? {});
        next();
    };
};

export const validateQueryParams = (schema: AnyZodObject): RequestHandler => {
    return async (req, _res, next) => {
        await schema.parseAsync(req.query);
        next();
    };
};
