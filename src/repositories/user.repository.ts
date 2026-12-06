import prisma from "../prisma/client";
import type { Prisma } from "../generated/prisma/client";

export class UserRepository {

    async createUser(data: Prisma.UserCreateInput) {
        return await prisma.user.create({
            data
        });
    }

    async findByEmail(email: string) {
        return await prisma.user.findUnique({
            where: { email }
        });
    }

    async findById(id: number) {
        return await prisma.user.findUnique({
            where: { id }
        });
    }

    async findAllAdmins(
        where: Prisma.UserWhereInput,
        skip: number,
        take: number,
        sortOrder: "asc" | "desc"
    ) {

        const adminFilter: Prisma.UserWhereInput = {
            ...where,
            role: "ADMIN"
        };

        const [admins, total] = await prisma.$transaction([

            prisma.user.findMany({
                where: adminFilter,
                skip,
                take,
                orderBy: [
                    { createdAt: sortOrder },
                    { id: sortOrder }
                ],
                select: {
                    id: true,
                    name: true,
                    email: true,
                    role: true,
                    isVerified: true,
                    isActive: true,
                    createdAt: true,
                    updatedAt: true
                }
            }),

            prisma.user.count({
                where: adminFilter
            })

        ]);

        return { admins, total };
    }

}