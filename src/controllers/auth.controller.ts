import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import { AuthService } from "../services/auth.service";

const authService = new AuthService();

export const login = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { email, password } = req.body;

        const result = await authService.login(email, password);

        res.cookie("accessToken", result.accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            maxAge: 60 * 60 * 1000,
            path: "/"
        });

        res.status(StatusCodes.OK).json({
            success: true,
            message: "Login successful",
            data: {
                user: result.user
            }
        });

    } catch (error) {
        next(error);
    }
};

export const getMe = (
    req: Request,
    res: Response
) => {
    res.status(StatusCodes.OK).json({
        success: true,
        message: "User fetched successfully",
        data: req.user
    });
};