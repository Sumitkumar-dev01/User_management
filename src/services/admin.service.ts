// import bcrypt from "bcryptjs";
// import { UserRepository } from "../repositories";
// import { CreateAdminDTO } from "../dto/admin.dto";
// import { BadRequestError } from "../utils/errors";

// import type { Prisma } from "../generated/prisma/client";
// import type { GetAdminsQuery } from "../validators";
// import { NotFoundError } from "../utils/errors";

// import type {UpdateAdminDTO} from "../validators";

// import {
//     getAdminsSchema,
//     adminIdSchema,
//     updateAdminSchema
// } from "../validators";



// const userRepository = new UserRepository();

// export class AdminService {

//     async createAdmin(data: CreateAdminDTO) {

//         const { name, email, password } = data;

//         const existingUser = await userRepository.findByEmail(email);

//         if (existingUser) {
//             throw new BadRequestError("Email already exists");
//         }

//         const hashedPassword = await bcrypt.hash(password, 12);

//         const admin = await userRepository.createUser({
//             name,
//             email,
//             password: hashedPassword,
//             role: "ADMIN",
//             isVerified: true,
//             isActive: true
//         });

//         return {
//             id: admin.id,
//             name: admin.name,
//             email: admin.email,
//             role: admin.role,
//             isVerified: admin.isVerified,
//             isActive: admin.isActive,
//             createdAt: admin.createdAt,
//             updatedAt: admin.updatedAt
//         };
//     }

//     async getAllAdmins(query: GetAdminsQuery) {

//     const {
//         page,
//         limit,
//         search,
//         isActive,
//         sortOrder
//     } = query;

//     const skip = (page - 1) * limit;

//     const where: Prisma.UserWhereInput = {};

//     if (search) {
//         where.OR = [
//             {
//                 name: {
//                     contains: search,
//                     mode: "insensitive"
//                 }
//             },
//             {
//                 email: {
//                     contains: search,
//                     mode: "insensitive"
//                 }
//             }
//         ];
//     }

//     if (isActive !== undefined) {
//         where.isActive = isActive;
//     }

//     const { admins, total } =
//         await userRepository.findAllAdmins(
//             where,
//             skip,
//             limit,
//             sortOrder
//         );

//     return {
//         admins,
//         pagination: {
//             total,
//             page,
//             limit,
//             totalPages: Math.ceil(total / limit),
//             hasNextPage: page * limit < total,
//             hasPreviousPage: page > 1
//         }
//     };
// }
// async getAdminById(id: number) {

//     const admin = await userRepository.findAdminById(id);

//     if (!admin) {
//         throw new NotFoundError("Admin not found");
//     }

//     return admin;
// }

// async updateAdmin(id: number, data: UpdateAdminDTO) {

//     // 1. Check whether Admin exists
//     const admin = await userRepository.findAdminById(id);

//     if (!admin) {
//         throw new NotFoundError("Admin not found");
//     }

//     // 2. Check for duplicate email
//     if (data.email && data.email !== admin.email) {

//         const existingUser =
//             await userRepository.findByEmail(data.email);

//         if (existingUser) {
//             throw new BadRequestError("Email already exists");
//         }
//     }

//     // 3. Prepare update data
//     const updateData: {
//         name?: string;
//         email?: string;
//         password?: string;
//     } = {};

//     if (data.name !== undefined) {
//         updateData.name = data.name;
//     }

//     if (data.email !== undefined) {
//         updateData.email = data.email;
//     }

//     // 4. Hash password if provided
//     if (data.password !== undefined) {
//         updateData.password = await bcrypt.hash(
//             data.password,
//             12
//         );
//     }

//     // 5. Update Admin
//     try {
//         return await userRepository.updateAdmin(
//             id,
//             updateData
//         );
//     } catch (error) {

//         if (error instanceof Prisma.PrismaClientKnownRequestError) {

//             if (error.code === "P2002") {
//                 throw new BadRequestError("Email already exists");
//             }

//             if (error.code === "P2025") {
//                 throw new NotFoundError("Admin not found");
//             }
//         }

//         throw error;
//     }
// }

// export const updateAdmin = async (
//     req: Request,
//     res: Response,
//     next: NextFunction
// ) => {

//     try {

//         const params = adminIdSchema.safeParse(req.params);

//         if (!params.success) {
//             return res.status(StatusCodes.BAD_REQUEST).json({
//                 success: false,
//                 message: "Invalid Admin ID",
//                 errors: params.error.flatten()
//             });
//         }

//         const body = updateAdminSchema.safeParse(req.body);

//         if (!body.success) {
//             return res.status(StatusCodes.BAD_REQUEST).json({
//                 success: false,
//                 message: "Invalid update data",
//                 errors: body.error.flatten()
//             });
//         }

//         const admin = await adminService.updateAdmin(
//             params.data.id,
//             body.data
//         );

//         res.setHeader("Cache-Control", "no-store");

//         res.status(StatusCodes.OK).json({
//             success: true,
//             message: "Admin updated successfully",
//             data: admin
//         });

//     } catch (error) {
//         next(error);
//     }
// };

// }



import bcrypt from "bcryptjs";
import { UserRepository, type ActivityActor } from "../repositories";
import { Prisma } from "../generated/prisma/client";

import type {
    CreateAdminDTO,
    GetAdminsQuery,
    UpdateAdminDTO
} from "../validators";

import {
    BadRequestError,
    ConflictError,
    NotFoundError
} from "../utils/errors";

const userRepository = new UserRepository();

export class AdminService {

    // 1. Create Admin
    async createAdmin(data: CreateAdminDTO, actor: ActivityActor) {

        const { name, email, password } = data;

        const existingUser =
            await userRepository.findByEmail(email);

        if (existingUser) {
            throw new ConflictError("An account with this email already exists.");
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const admin = await userRepository.createUser({
            name,
            email,
            password: hashedPassword,
            role: "ADMIN",
            isVerified: true,
            isActive: true
        }, actor);

        return {
            id: admin.id,
            name: admin.name,
            email: admin.email,
            role: admin.role,
            isVerified: admin.isVerified,
            isActive: admin.isActive,
            createdAt: admin.createdAt,
            updatedAt: admin.updatedAt
        };
    }

    // 2. Get All Admins
    async getAllAdmins(query: GetAdminsQuery) {

        const {
            page,
            limit,
            search,
            isActive,
            sortOrder
        } = query;

        const skip = (page - 1) * limit;

        const where: Prisma.UserWhereInput = {};

        if (search) {
            where.OR = [
                {
                    name: {
                        contains: search,
                        mode: "insensitive"
                    }
                },
                {
                    email: {
                        contains: search,
                        mode: "insensitive"
                    }
                }
            ];
        }

        if (isActive !== undefined) {
            where.isActive = isActive;
        }

        const { admins, total } =
            await userRepository.findAllAdmins(
                where,
                skip,
                limit,
                sortOrder
            );

        return {
            admins,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
                hasNextPage: page * limit < total,
                hasPreviousPage: page > 1
            }
        };
    }

    // 3. Get Admin by ID
    async getAdminById(id: number) {

        const admin =
            await userRepository.findAdminById(id);

        if (!admin) {
            throw new NotFoundError("Admin not found");
        }

        return admin;
    }

    // 4. Update Admin
    async updateAdmin(id: number, data: UpdateAdminDTO, actor: ActivityActor) {

        const admin =
            await userRepository.findAdminById(id);

        if (!admin) {
            throw new NotFoundError("Admin not found");
        }

        // Check duplicate email
        if (data.email && data.email !== admin.email) {

            const existingUser =
                await userRepository.findByEmail(data.email);

            if (existingUser) {
                throw new ConflictError("An account with this email already exists.");
            }
        }

        // Prepare update data
        const updateData: {
            name?: string;
            email?: string;
            password?: string;
        } = {};

        if (data.name !== undefined) {
            updateData.name = data.name;
        }

        if (data.email !== undefined) {
            updateData.email = data.email;
        }

        // Hash password
        if (data.password !== undefined) {
            updateData.password = await bcrypt.hash(
                data.password,
                12
            );
        }

        try {

            return await userRepository.updateManagedAccount(
                id,
                "ADMIN",
                updateData,
                actor
            );

        } catch (error) {

            if (
                error instanceof
                Prisma.PrismaClientKnownRequestError
            ) {

                if (error.code === "P2002") {
                    throw new ConflictError(
                        "An account with this email already exists."
                    );
                }

                if (error.code === "P2025") {
                    throw new NotFoundError(
                        "Admin not found"
                    );
                }
            }

            throw error;
        }
    }


    async softDeleteAdmin(id: number, actor: ActivityActor) {

    // 1. Check whether Admin exists
    const admin = await userRepository.findAdminById(id);

    if (!admin) {
        throw new NotFoundError("Admin not found");
    }

    // 2. Check whether Admin is already inactive
    if (!admin.isActive) {
        throw new BadRequestError(
            "Admin is already deactivated"
        );
    }

    // 3. Deactivate Admin
    try {

        return await userRepository.updateManagedAccount(id, "ADMIN", { isActive: false }, actor);

    } catch (error) {

        if (
            error instanceof Prisma.PrismaClientKnownRequestError
            && error.code === "P2025"
        ) {

            const currentAdmin =
                await userRepository.findAdminById(id);

            if (!currentAdmin) {
                throw new NotFoundError("Admin not found");
            }

            if (!currentAdmin.isActive) {
                throw new BadRequestError(
                    "Admin is already deactivated"
                );
            }
        }

        throw error;
    }
}
}
