import {
    Request,
    Response,
    NextFunction
} from "express";

import { StatusCodes } from "http-status-codes";

import { UserService } from "../services/user.service";

const userService = new UserService();

export const registerUser = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {

    try {

        const user = await userService.registerUser(
            req.body
        );

        res.setHeader("Cache-Control", "no-store");

        res.status(StatusCodes.CREATED).json({
            success: true,
            message: "User registered successfully",
            data: user
        });

    } catch (error) {
        next(error);
    }
};

export const createUser = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {

    try {

        const user = await userService.registerUser(
            req.body
        );

        res.setHeader("Cache-Control", "no-store");

        res.status(StatusCodes.CREATED).json({
            success: true,
            message: "User created successfully by Admin",
            data: user
        });

    } catch (error) {
        next(error);
    }
};