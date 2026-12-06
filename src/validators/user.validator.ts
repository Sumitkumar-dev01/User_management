import { z } from "zod";

export const registerUserSchema = z.object({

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

export type RegisterUserDTO = z.infer<
    typeof registerUserSchema
>;