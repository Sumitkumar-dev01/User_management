export const passwordResetQueueName = "password-reset";
export const passwordResetLifetimeMs = 15 * 60 * 1000;
export type PasswordResetJob = { email: string };
