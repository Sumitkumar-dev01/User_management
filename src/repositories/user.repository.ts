import { recordActivity, type ActivityActor } from "./activity-log.repository";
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

    async createUser(
        { role, ...data }: Omit<Prisma.UserCreateInput, "accessRole"> & { role: Role },
        actor?: ActivityActor
    ) {
        const createData = { ...data, accessRole: { connect: { code: role } } };
        if (!actor) return prisma.user.create({ data: createData });

        return prisma.$transaction(async transaction => {
            const account = await transaction.user.create({ data: createData, select: accountSummary });
            await recordActivity(transaction, actor, account, "CREATED");
            return account;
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
                sessionsRevokedAt: true,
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

    async findAdminById(id: number) {
        return prisma.user.findUnique({ where: { id, role: "ADMIN" }, select: accountSummary });
    }

    async updateManagedAccount(
        id: number,
        role: "USER" | "ADMIN",
        data: { name?: string; email?: string; password?: string; isActive?: boolean },
        actor: ActivityActor
    ) {
        return prisma.$transaction(async transaction => {
            // Lock the row so the before snapshot matches the version being updated.
            await transaction.$queryRaw`SELECT id FROM "User" WHERE id = ${id} AND role = ${role}::"Role" FOR UPDATE`;
            const where = { id, role };
            const previous = await transaction.user.findUniqueOrThrow({ where, select: accountSummary });
            if (data.isActive === true && previous.isActive) return previous;

            const revokedAt = data.isActive !== undefined ? new Date() : undefined;
            const account = await transaction.user.update({
                where: { ...where, isActive: data.isActive === false && role === "ADMIN" ? true : undefined },
                data: { ...data, sessionsRevokedAt: revokedAt },
                select: accountSummary
            });

            if (revokedAt) {
                await transaction.refreshSession.updateMany({
                    where: { userId: id, revokedAt: null, expiresAt: { gt: revokedAt } },
                    data: { revokedAt }
                });
            }

            if (data.password !== undefined || previous.name !== account.name ||
                previous.email !== account.email || previous.isActive !== account.isActive) {
                const action = previous.isActive === account.isActive
                    ? "UPDATED"
                    : account.isActive ? "REACTIVATED" : "DEACTIVATED";
                await recordActivity(transaction, actor, account, action, previous);
            }
            return account;
        });
    }
}
