import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import { AdminService } from "../services/admin.service";

import { getAdminsSchema } from "../validators/admin.validator";
import { adminIdSchema } from "../validators/admin.validator";

import {
   
    updateAdminSchema
} from "../validators/admin.validator";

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


export const getAdminById = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {

    try {

        const params = adminIdSchema.safeParse(req.params);

        if (!params.success) {
            return res.status(StatusCodes.BAD_REQUEST).json({
                success: false,
                message: "Invalid Admin ID",
                errors: params.error.flatten()
            });
        }

        const admin = await adminService.getAdminById(
            params.data.id
        );

        res.setHeader("Cache-Control", "no-store");

        res.status(StatusCodes.OK).json({
            success: true,
            message: "Admin fetched successfully",
            data: admin
        });

    } catch (error) {
        next(error);
    }
};


export const updateAdmin = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {

    try {

        const params = adminIdSchema.safeParse(req.params);

        if (!params.success) {
            return res.status(StatusCodes.BAD_REQUEST).json({
                success: false,
                message: "Invalid Admin ID",
                errors: params.error.flatten()
            });
        }

        const body = updateAdminSchema.safeParse(req.body);

        if (!body.success) {
            return res.status(StatusCodes.BAD_REQUEST).json({
                success: false,
                message: "Invalid update data",
                errors: body.error.flatten()
            });
        }

        const admin = await adminService.updateAdmin(
            params.data.id,
            body.data
        );

        res.setHeader("Cache-Control", "no-store");

        res.status(StatusCodes.OK).json({
            success: true,
            message: "Admin updated successfully",
            data: admin
        });

    } catch (error) {
        next(error);
    }
};


export const softDeleteAdmin = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {

    try {

        const params = adminIdSchema.safeParse(req.params);

        if (!params.success) {
            return res.status(StatusCodes.BAD_REQUEST).json({
                success: false,
                message: "Invalid Admin ID",
                errors: params.error.flatten()
            });
        }

        const admin = await adminService.softDeleteAdmin(
            params.data.id
        );

        res.setHeader("Cache-Control", "no-store");

        res.status(StatusCodes.OK).json({
            success: true,
            message: "Admin deactivated successfully",
            data: admin
        });

    } catch (error) {
        next(error);
    }
};