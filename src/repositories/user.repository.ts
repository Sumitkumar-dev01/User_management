import { prisma } from "../prisma";
import type { Prisma, Role } from "../generated/prisma/client";

const accountSummary = {
    id: true,
    name: true,
    email: true,
    role: true,
    isVerified: true,
    isActive: true,
    createdAt: true,
    updatedAt: true
} satisfies Prisma.UserSelect;

export class UserRepository {

    async createUser({ role, ...data }: Omit<Prisma.UserCreateInput, "accessRole"> & { role: Role }) {
        return await prisma.user.create({
            data: { ...data, accessRole: { connect: { code: role } } }
        });
    }

    async findByEmail(email: string) {
        return await prisma.user.findUnique({
            where: { email }
        });
    }

    async findById(id: number, sessionId?: string) {
        return await prisma.user.findUnique({
            where: {
                id,
                refreshSessions: sessionId ? {
                    some: { id: sessionId, revokedAt: null, expiresAt: { gt: new Date() } }
                } : undefined
            },
            select: {
                id: true,
                email: true,
                role: true,
                isActive: true,
                passwordChangedAt: true,
                accessRole: {
                    select: {
                        permissions: { select: { permissionCode: true } }
                    }
                }
            }
        });
    }

    async findAllAdmins(
        where: Prisma.UserWhereInput,
        skip: number,
        take: number,
        sortOrder: Prisma.SortOrder
    ) {
        const { accounts, total } = await this.findAccounts("ADMIN", where, skip, take, sortOrder);
        return { admins: accounts, total };
    }

    async findAllUsers(
        where: Prisma.UserWhereInput,
        skip: number,
        take: number,
        sortOrder: Prisma.SortOrder
    ) {
        const { accounts, total } = await this.findAccounts("USER", where, skip, take, sortOrder);
        return { users: accounts, total };
    }

    private async findAccounts(
        role: "ADMIN" | "USER",
        where: Prisma.UserWhereInput,
        skip: number,
        take: number,
        sortOrder: Prisma.SortOrder
    ) {
        const filter = { ...where, role };
        const [accounts, total] = await prisma.$transaction([
            prisma.user.findMany({
                where: filter,
                skip,
                take,
                orderBy: [{ createdAt: sortOrder }, { id: sortOrder }],
                select: accountSummary
            }),
            prisma.user.count({ where: filter })
        ], { isolationLevel: "RepeatableRead" });

        return { accounts, total };
    }

    async updateRegularUser(id: number, data: { name?: string; email?: string; isActive?: false }) {
        return prisma.user.update({
            where: { id, role: "USER" },
            data,
            select: accountSummary
        });
    }

    async findAdminById(id: number) {

    return await prisma.user.findUnique({
        where: {
            id,
            role: "ADMIN"
        },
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
    });

}

async updateAdmin(
    id: number,
    data: {
        name?: string;
        email?: string;
        password?: string;
    }
) {
    return await prisma.user.update({
        where: {
            id,
            role: "ADMIN"
        },
        data,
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
    });
}

async softDeleteAdmin(id: number) {

    return await prisma.user.update({
        where: {
            id,
            role: "ADMIN",
            isActive: true
        },
        data: {
            isActive: false
        },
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
    });
}

}
