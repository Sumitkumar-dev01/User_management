import type { Role } from "../generated/prisma/client";
import { prisma } from "../prisma";

export class RefreshSessionRepository {
    async createForCredentials(
        userId: number,
        email: string,
        passwordDigest: string,
        refreshDigest: string,
        expiresAt: Date
    ) {
        return prisma.$transaction(async tx => {
            // Check the current credentials and lock the account until the session is stored.
            const [user] = await tx.$queryRaw<Array<{
                id: number;
                name: string;
                email: string;
                role: Role;
                isVerified: boolean;
            }>>`
                SELECT "id", "name", "email", "role"::text, "isVerified"
                FROM "User"
                WHERE "id" = ${userId} AND "email" = ${email} AND "isActive"
                  AND sha256(convert_to("password", 'UTF8')) = decode(${passwordDigest}, 'hex')
                FOR SHARE
            `;
            if (!user) return null;

            const session = await tx.refreshSession.create({
                data: { userId, expiresAt, tokens: { create: { digest: refreshDigest } } },
                select: { id: true }
            });
            return { session, user };
        });
    }

    async rotate(digest: string, replacementDigest: string) {
        return prisma.$transaction(async tx => {
            const token = await tx.refreshToken.findUnique({
                where: { digest },
                select: { sessionId: true }
            });
            if (!token) return null;

            // Serialize rotation and revocation for the entire session.
            await tx.$queryRaw`
                SELECT "id" FROM "RefreshSession"
                WHERE "id" = ${token.sessionId}::uuid
                FOR UPDATE
            `;

            const current = await tx.refreshToken.findUnique({
                where: { digest },
                select: {
                    consumedAt: true,
                    session: {
                        select: {
                            id: true,
                            expiresAt: true,
                            revokedAt: true,
                            user: { select: { id: true, role: true, isActive: true } }
                        }
                    }
                }
            });

            const now = new Date();
            if (!current || current.session.revokedAt || current.session.expiresAt <= now) return null;

            const { session } = current;
            if (current.consumedAt || !session.user.isActive) {
                await tx.refreshSession.update({
                    where: { id: session.id },
                    data: { revokedAt: now }
                });
                return null;
            }

            await tx.refreshToken.update({ where: { digest }, data: { consumedAt: now } });
            await tx.refreshToken.create({ data: { digest: replacementDigest, sessionId: session.id } });
            return session;
        }, { isolationLevel: "ReadCommitted" });
    }

    async revoke(digest: string) {
        await prisma.refreshSession.updateMany({
            where: { revokedAt: null, tokens: { some: { digest } } },
            data: { revokedAt: new Date() }
        });
    }
}
