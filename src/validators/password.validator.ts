import { z } from "zod";

export const newPasswordSchema = z
    .string({ required_error: "Enter a password.", invalid_type_error: "Password must be text." })
    .min(8, "Password must contain at least 8 characters.")
    .max(15, "Password must contain at most 15 characters.")
    .regex(/[A-Z]/, "Password must include an uppercase letter.")
    .regex(/[a-z]/, "Password must include a lowercase letter.")
    .regex(/[0-9]/, "Password must include a number.")
    .regex(/[^A-Za-z0-9]/, "Password must include a special character.")
    .refine(
        password => Buffer.byteLength(password, "utf8") <= 72,
        "Password is too long when encoded. Use fewer characters."
    );
