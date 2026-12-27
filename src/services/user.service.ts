import bcrypt from "bcryptjs";
import { UserRepository, type ActivityActor } from "../repositories";
import { Prisma } from "../generated/prisma/client";
import type { GetUsersQuery, RegisterUserDTO, UpdateUserDTO } from "../validators";
import { ConflictError, NotFoundError } from "../utils/errors";

const userRepository = new UserRepository();

export class UserService {

    async registerUser(data: RegisterUserDTO, actor?: ActivityActor) {

        const { name, email, password } = data;

        // 1. Check if email already exists

        const existingUser =
            await userRepository.findByEmail(email);

        if (existingUser) {
            throw new ConflictError("An account with this email already exists.");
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
            }, actor);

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
                throw new ConflictError("An account with this email already exists.");
            }

            throw error;
        }
    }

    async getUsers({ page, limit, search, isActive, sortOrder }: GetUsersQuery) {
        const where: Prisma.UserWhereInput = { isActive };

        if (search) {
            where.OR = [
                { name: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } }
            ];
        }

        const { users, total } = await userRepository.findAllUsers(
            where,
            (page - 1) * limit,
            limit,
            sortOrder
        );

        return {
            users,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
                hasNextPage: page * limit < total,
                hasPreviousPage: page > 1 && total > 0
            }
        };
    }

    async updateUser(id: number, data: UpdateUserDTO, actor: ActivityActor) {
        return this.writeUser(id, data, actor);
    }

    async deactivateUser(id: number, actor: ActivityActor) {
        return this.writeUser(id, { isActive: false }, actor);
    }

    private async writeUser(id: number, data: UpdateUserDTO & { isActive?: false }, actor: ActivityActor) {
        try {
            return await userRepository.updateManagedAccount(id, "USER", data, actor);
        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError) {
                if (error.code === "P2025") throw new NotFoundError("User not found.");
                if (error.code === "P2002") throw new ConflictError("An account with this email already exists.");
            }
            throw error;
        }
    }
}
