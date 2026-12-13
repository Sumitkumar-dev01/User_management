import { z } from "zod";

export const managedAccountsQuerySchema = z.object({

    page: z.coerce.number()
        .int("Page must be a whole number.")
        .min(1, "Page must be at least 1.")
        .default(1),

    limit: z.coerce.number()
        .int("Limit must be a whole number.")
        .min(1, "Limit must be at least 1.")
        .max(100, "Limit must be at most 100.")
        .default(10),

    search: z.string()
        .trim()
        .max(100)
        .optional(),

    isActive: z.enum(["true", "false"])
        .transform(value => value === "true")
        .optional(),

    sortOrder: z.enum(["asc", "desc"])
        .default("desc")

}).strict();
