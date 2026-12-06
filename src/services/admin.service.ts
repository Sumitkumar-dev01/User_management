import bcrypt from "bcryptjs";
import { UserRepository } from "../repositories/user.repository";
import { CreateAdminDTO } from "../dto/admin.dto";
import { BadRequestError } from "../utils/errors/app.error";

import type { Prisma } from "../generated/prisma/client";
import type { GetAdminsQuery } from "../validators/admin.validator";

const userRepository = new UserRepository();

export class AdminService {

    async createAdmin(data: CreateAdminDTO) {

        const { name, email, password } = data;

        const existingUser = await userRepository.findByEmail(email);

        if (existingUser) {
            throw new BadRequestError("Email already exists");
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const admin = await userRepository.createUser({
            name,
            email,
            password: hashedPassword,
            role: "ADMIN",
            isVerified: true,
            isActive: true
        });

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
}