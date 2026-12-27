import { z } from "zod";

const positiveId = z.coerce.number().int().min(1).max(2147483647);

export const activityQuerySchema = z.object({
    page: z.coerce.number().int().min(1).max(100000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    action: z.enum(["CREATED", "UPDATED", "DEACTIVATED", "REACTIVATED"]).optional(),
    actorEmail: z.string().trim().min(1).max(254).optional(),
    targetId: positiveId.optional(),
    from: z.string().date().optional(),
    to: z.string().date().optional()
}).strict().refine(({ from, to }) => !from || !to || from <= to, {
    path: ["to"],
    message: "The end date must be on or after the start date."
});
