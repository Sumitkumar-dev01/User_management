import { z } from "zod";
import { newPasswordSchema } from "./password.validator";

const namePattern = new RegExp("^(?:\\p{L}\\p{M}*| )+$", "u");

export const accountRegistrationSchema = z.object({
    name: z.string({ required_error: "Enter a name.", invalid_type_error: "Name must be text." })
        .trim()
        .min(2, "Name must contain at least 2 characters.")
        .max(20, "Name must contain at most 20 characters.")
        .regex(namePattern, "Name must contain only letters and spaces."),

    email: z.string({ required_error: "Enter your email address.", invalid_type_error: "Email address must be text." })
        .trim()
        .email("Enter a valid email address.")
        .toLowerCase(),

    password: newPasswordSchema
}).strict();
