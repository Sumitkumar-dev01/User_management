import type { ActivityAction, Prisma } from "../generated/prisma/client";

export type ActivityActor = NonNullable<Express.Request["user"]>;

type AccountSnapshot = {
    id: number;
    role: ActivityActor["role"];
    name: string;
    email: string;
    isActive: boolean;
};

export async function recordActivity(
    transaction: Prisma.TransactionClient,
    actor: ActivityActor,
    target: AccountSnapshot,
    action: ActivityAction,
    previous?: AccountSnapshot
) {
    const changes: Record<string, { before: string | boolean; after: string | boolean }> = {};
    if (previous) {
        for (const field of ["name", "email", "isActive"] as const) {
            if (previous[field] !== target[field]) {
                changes[field] = { before: previous[field], after: target[field] };
            }
        }
    }

    await transaction.activityLog.create({
        data: {
            actorId: actor.id,
            actorEmail: actor.email,
            actorRole: actor.role,
            targetId: target.id,
            targetRole: target.role,
            targetName: target.name,
            targetEmail: target.email,
            action,
            changes
        }
    });
}
