import { z } from "zod";

export const createAdminSchema = z.object({

    name: z.string()
        .trim()
        .min(2, "Name must contain at least 2 characters")
        .max(100),

    email: z.string()
        .trim()
        .email("Invalid email address")
        .toLowerCase(),

    password: z.string()
        .min(8, "Password must contain at least 8 characters")
        .max(64)
        .regex(/[A-Z]/, "Uppercase letter required")
        .regex(/[a-z]/, "Lowercase letter required")
        .regex(/[0-9]/, "Number required")
        .regex(/[^A-Za-z0-9]/, "Special character required")
        .refine(
            password => Buffer.byteLength(password, "utf8") <= 72,
            "Password exceeds bcrypt's 72-byte limit"
        )

}).strict();

export type CreateAdminDTO = z.infer<typeof createAdminSchema>;


export const getAdminsSchema = z.object({

    page: z.coerce.number()
        .int()
        .min(1)
        .default(1),

    limit: z.coerce.number()
        .int()
        .min(1)
        .max(100)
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

export type GetAdminsQuery = z.infer<typeof getAdminsSchema>;