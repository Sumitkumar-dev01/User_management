import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import { AdminService } from "../services";

import { adminIdSchema, getAdminsSchema, updateAdminSchema } from "../validators";

const adminService = new AdminService();

export const createAdmin = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const admin = await adminService.createAdmin(req.body, req.user!);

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

        const query = getAdminsSchema.parse(req.query);

        const result = await adminService.getAllAdmins(
            query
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

        const params = adminIdSchema.parse(req.params);

        const admin = await adminService.getAdminById(
            params.id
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

        const params = adminIdSchema.parse(req.params);

        const body = updateAdminSchema.parse(req.body);

        const admin = await adminService.updateAdmin(
            params.id,
            body, req.user!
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

        const params = adminIdSchema.parse(req.params);

        const admin = await adminService.softDeleteAdmin(
            params.id, req.user!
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
