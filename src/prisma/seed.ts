import bcrypt from "bcryptjs";
import prisma from "./client";
import { UserRepository } from "../repositories/user.repository";

const userRepository = new UserRepository();

async function seedSuperAdmin() {

    const email = process.env.SUPER_ADMIN_EMAIL;
    const password = process.env.SUPER_ADMIN_PASSWORD;

    if (!email || !password) {
        throw new Error("Super Admin credentials are missing");
    }

    const existingSuperAdmin = await prisma.user.findFirst({
        where: { role: "SUPER_ADMIN" }
    });

    if (existingSuperAdmin) {
        console.log("Super Admin already exists");
        return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await userRepository.createUser({
        /**
         * i have hardcoded the value of name i'll fix this issue.
         */
        name: "Sumit kumar",
        email,
        password: hashedPassword,
        role: "SUPER_ADMIN",
        isVerified: true,
        isActive: true
    });

    console.log("Super Admin created successfully");
}

seedSuperAdmin()
    .catch((error) => {
        console.error("Seeding failed:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });