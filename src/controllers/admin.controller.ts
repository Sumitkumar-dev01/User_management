import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import { AdminService } from "../services/admin.service";

import { getAdminsSchema } from "../validators/admin.validator";

const adminService = new AdminService();

export const createAdmin = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const admin = await adminService.createAdmin(req.body);

        res.status(StatusCodes.CREATED).json({
            success: true,
            message: "Admin created successfully",
            data: admin
        });

    } catch (error) {
        next(error);
    }
};

export const getAllAdmins = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {

    try {

        const query = getAdminsSchema.safeParse(req.query);

        if (!query.success) {
            return res.status(StatusCodes.BAD_REQUEST).json({
                success: false,
                message: "Invalid query parameters",
                errors: query.error.flatten()
            });
        }

        const result = await adminService.getAllAdmins(
            query.data
        );

        res.status(StatusCodes.OK).json({
            success: true,
            message: "Admins fetched successfully",
            data: result.admins,
            pagination: result.pagination
        });

    } catch (error) {
        next(error);
    }
};