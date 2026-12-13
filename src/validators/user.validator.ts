import { z } from "zod";
import { managedAccountsQuerySchema } from "./managed-account.validator";
import { accountRegistrationSchema } from "./account-registration.validator";
export const registerUserSchema = accountRegistrationSchema;
export type RegisterUserDTO = z.infer<
    typeof registerUserSchema
>;

export { managedAccountsQuerySchema as getUsersSchema } from "./managed-account.validator";
export type GetUsersQuery = z.infer<typeof managedAccountsQuerySchema>;

export const userIdSchema = z.object({
    id: z.coerce.number()
        .int("User ID must be an integer.")
        .min(1, "User ID must be positive.")
        .max(2147483647, "User ID is out of range.")
});

export const updateUserSchema = registerUserSchema
    .pick({ name: true, email: true })
    .partial()
    .refine(data => Object.keys(data).length > 0, "Provide a name or email to update.");

export type UpdateUserDTO = z.infer<typeof updateUserSchema>;
