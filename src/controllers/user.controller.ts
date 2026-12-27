import {
    Request,
    Response,
    NextFunction
} from "express";

import { StatusCodes } from "http-status-codes";

import { UserService } from "../services";
import { getUsersSchema, updateUserSchema, userIdSchema } from "../validators";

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
            req.body, req.user!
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
export const getUsers = async (req: Request, res: Response) => {
    const query = getUsersSchema.parse(req.query);
    const { users, pagination } = await userService.getUsers(query);

    res.setHeader("Cache-Control", "no-store");
    res.status(StatusCodes.OK).json({ success: true, data: users, pagination });
};

export const updateUser = async (req: Request, res: Response) => {
    const { id } = userIdSchema.parse(req.params);
    const changes = updateUserSchema.parse(req.body ?? {});
    const user = await userService.updateUser(id, changes, req.user!);

    res.setHeader("Cache-Control", "no-store");
    res.status(StatusCodes.OK).json({ success: true, message: "User updated successfully", data: user });
};

export const deactivateUser = async (req: Request, res: Response) => {
    const { id } = userIdSchema.parse(req.params);
    const user = await userService.deactivateUser(id, req.user!);

    res.setHeader("Cache-Control", "no-store");
    res.status(StatusCodes.OK).json({ success: true, message: "User deactivated successfully", data: user });
};
