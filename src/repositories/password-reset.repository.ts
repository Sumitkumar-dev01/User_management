import { createHash } from "node:crypto";
import { prisma } from "../prisma";

export function passwordResetDigest(value: string) {
    return createHash("sha256").update(value).digest("hex");
}

export class PasswordResetRepository {
    async prepare(digest: string, email: string, expiresAt: Date) {
        const user = await prisma.user.findUnique({
            where: { email },
            select: { id: true, email: true, password: true, isActive: true }
        });
        if (!user?.isActive) return null;

        const passwordDigest = passwordResetDigest(user.password);
        const ticket = await prisma.passwordReset.upsert({
            where: { digest },
            create: { digest, email: user.email, userId: user.id, passwordDigest, expiresAt },
            update: {}
        });

        return !ticket.consumedAt && ticket.expiresAt > new Date() && ticket.userId === user.id &&
            ticket.email === user.email && ticket.passwordDigest === passwordDigest ? ticket : null;
    }

    async findPending(digest: string) {
        return prisma.passwordReset.findUnique({
            where: { digest, consumedAt: null, expiresAt: { gt: new Date() } },
            select: { userId: true, email: true, passwordDigest: true }
        });
    }

    async reset(digest: string, ticket: NonNullable<Awaited<ReturnType<PasswordResetRepository["findPending"]>>>, password: string) {
        return prisma.$transaction(async tx => {
            const [user] = await tx.$queryRaw<Array<{ id: number }>>`
                SELECT "id" FROM "User"
                WHERE "id" = ${ticket.userId} AND "email" = ${ticket.email} AND "isActive"
                  AND sha256(convert_to("password", 'UTF8')) = decode(${ticket.passwordDigest}, 'hex')
                FOR UPDATE
            `;
            if (!user) return false;

            const now = new Date();
            const consumed = await tx.passwordReset.updateMany({
                where: { digest, userId: user.id, consumedAt: null, expiresAt: { gt: now } },
                data: { consumedAt: now }
            });
            if (!consumed.count) return false;

            await tx.user.update({ where: { id: user.id }, data: { password, passwordChangedAt: now } });
            await tx.passwordReset.updateMany({
                where: { userId: user.id, consumedAt: null },
                data: { consumedAt: now }
            });
            await tx.refreshSession.updateMany({
                where: { userId: user.id, revokedAt: null },
                data: { revokedAt: now }
            });
            return true;
        });
    }
}
