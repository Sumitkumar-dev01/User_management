import type { RequestHandler } from "express";
import { prisma } from "../prisma";
import type { Prisma } from "../generated/prisma/client";
import { activityQuerySchema, userIdSchema } from "../validators";
import { NotFoundError } from "../utils/errors";

export function listActivity(targetRole: "ADMIN" | "USER", accountHistory = false): RequestHandler {
    return async (req, res) => {
        const { page, limit, action, actorEmail, targetId, from, to } = activityQuerySchema.parse(req.query);
        const accountId = accountHistory ? userIdSchema.parse(req.params).id : targetId;
        if (accountHistory) {
            const account = await prisma.user.findFirst({
                where: { id: accountId, role: targetRole },
                select: { id: true }
            });
            if (!account) throw new NotFoundError("Account not found.");
        }

        const where: Prisma.ActivityLogWhereInput = {
            targetRole,
            action,
            targetId: accountId,
            actorEmail: actorEmail ? { equals: actorEmail, mode: "insensitive" } : undefined,
            createdAt: {
                gte: from ? new Date(`${from}T00:00:00.000Z`) : undefined,
                lte: to ? new Date(`${to}T23:59:59.999Z`) : undefined
            }
        };
        const [data, total] = await prisma.$transaction([
            prisma.activityLog.findMany({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: [{ createdAt: "desc" }, { id: "desc" }]
            }),
            prisma.activityLog.count({ where })
        ], { isolationLevel: "RepeatableRead" });

        res.setHeader("Cache-Control", "no-store");
        res.json({
            success: true,
            data,
            pagination: {
                page, limit, total,
                totalPages: Math.ceil(total / limit),
                hasNextPage: page * limit < total,
                hasPreviousPage: page > 1 && total > 0
            }
        });
    };
}
