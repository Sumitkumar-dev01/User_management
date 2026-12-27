import type { RequestHandler } from "express";
import { Prisma } from "../generated/prisma/client";
import { UserRepository } from "../repositories";
import { NotFoundError } from "../utils/errors";
import { userIdSchema } from "../validators";

const accounts = new UserRepository();

export function reactivateAccount(role: "ADMIN" | "USER"): RequestHandler {
    return async (req, res) => {
        const { id } = userIdSchema.parse(req.params);
        try {
            const account = await accounts.updateManagedAccount(id, role, { isActive: true }, req.user!);
            res.setHeader("Cache-Control", "no-store");
            res.json({ success: true, message: "Account is active.", data: account });
        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
                throw new NotFoundError("Account not found.");
            }
            throw error;
        }
    };
}
