import bcrypt from "bcryptjs";
import { PasswordResetRepository, passwordResetDigest } from "../repositories";
import { BadRequestError } from "../utils/errors";

const resets = new PasswordResetRepository();

export async function resetAccountPassword(token: string, password: string) {
    const digest = passwordResetDigest(token);
    const invalidToken = "This password reset link is invalid or expired. Request a new one.";
    const ticket = await resets.findPending(digest);
    if (!ticket) throw new BadRequestError(invalidToken);

    const passwordHash = await bcrypt.hash(password, 12);
    if (!await resets.reset(digest, ticket, passwordHash)) throw new BadRequestError(invalidToken);
}
