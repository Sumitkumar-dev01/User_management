import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { UserRepository } from "../repositories/user.repository";
import { serverConfig } from "../config";
import {
    UnauthorizedError,
    ForbiddenError,
    InternalServerError
} from "../utils/errors/app.error";

const userRepository = new UserRepository();

export class AuthService {

    async login(email: string, password: string) {

        // 1. Find user
        const user = await userRepository.findByEmail(email);

        if (!user) {
            throw new UnauthorizedError("Invalid email or password");
        }

        // 2. Verify password
        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            throw new UnauthorizedError("Invalid email or password");
        }

        // 3. Check account status
        if (!user.isActive) {
            throw new ForbiddenError("Account is inactive");
        }

        // 4. Validate JWT configuration
        if (!serverConfig.JWT_SECRET) {
            throw new InternalServerError("JWT configuration missing");
        }

        // 5. Generate access token
        const accessToken = jwt.sign(
            {
                userId: user.id,
                role: user.role
            },
            serverConfig.JWT_SECRET,
            {
                expiresIn: "1h"
            }
        );

        // 6. Return response without password
        return {
            accessToken,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                isVerified: user.isVerified
            }
        };
    }
}