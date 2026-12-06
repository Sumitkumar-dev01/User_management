import bcrypt from "bcryptjs";

import { UserRepository } from "../repositories/user.repository";

import { Prisma } from "../generated/prisma/client";

import type {
    RegisterUserDTO
} from "../validators/user.validator";

import {
    ConflictError
} from "../utils/errors/app.error";

const userRepository = new UserRepository();

export class UserService {

    async registerUser(data: RegisterUserDTO) {

        const { name, email, password } = data;

        // 1. Check if email already exists

        const existingUser =
            await userRepository.findByEmail(email);

        if (existingUser) {
            throw new ConflictError("Email already exists");
        }

        // 2. Hash the password

        const hashedPassword = await bcrypt.hash(
            password,
            12
        );

        try {

            // 3. Create the User

            const user = await userRepository.createUser({
                name,
                email,
                password: hashedPassword,
                role: "USER",
                isVerified: false,
                isActive: true
            });

            // 4. Return safe User details

            return {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                isVerified: user.isVerified,
                isActive: user.isActive,
                createdAt: user.createdAt,
                updatedAt: user.updatedAt
            };

        } catch (error) {

            if (
                error instanceof Prisma.PrismaClientKnownRequestError
                && error.code === "P2002"
            ) {
                throw new ConflictError("Email already exists");
            }

            throw error;
        }
    }
}