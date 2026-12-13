import { z } from "zod";
import { newPasswordSchema } from "./password.validator";

export const loginSchema = z.object({
    email: z
        .string({ required_error: "Enter your email address.", invalid_type_error: "Email address must be text." })
        .email("Enter a valid email address."),
    password: z
        .string({ required_error: "Enter your password.", invalid_type_error: "Password must be text." })
        .min(1, "Enter your password.")
});

export const forgotPasswordSchema = z.object({
    email: z.string().trim().email("Enter a valid email address.").toLowerCase()
}).strict();

export const resetPasswordSchema = z.object({
    token: z.string().regex(/^[A-Za-z0-9_-]{43}$/, "Enter a valid reset token."),
    password: newPasswordSchema
}).strict();
