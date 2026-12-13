import { z } from "zod";
import { managedAccountsQuerySchema } from "./managed-account.validator";
import { accountRegistrationSchema } from "./account-registration.validator";

export const createAdminSchema = accountRegistrationSchema;

export type CreateAdminDTO = z.infer<typeof createAdminSchema>;


export const getAdminsSchema = managedAccountsQuerySchema;

export type GetAdminsQuery = z.infer<typeof getAdminsSchema>;

export const adminIdSchema = z.object({
    id: z.coerce.number()
        .int("Admin ID must be an integer")
        .positive("Admin ID must be positive")
        .max(2147483647, "Invalid Admin ID")
}).strict();

export type AdminIdParams = z.infer<typeof adminIdSchema>;

export const updateAdminSchema = createAdminSchema
    .partial()
    .refine(
        data => Object.keys(data).length > 0,
        {
            message: "At least one field is required"
        }
    );

export type UpdateAdminDTO = z.infer<typeof updateAdminSchema>;
