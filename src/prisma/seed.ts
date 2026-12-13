import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import bcrypt from "bcryptjs";
import { Prisma } from "../generated/prisma/client";
import { UserRepository } from "../repositories";
import { registerUserSchema } from "../validators";
import { prisma } from "./index";

async function readAccountDetails() {
    if (!process.stdin.isTTY || !process.stdout.isTTY) {
        throw new Error("Run this command in an interactive terminal.");
    }

    let hideInput = false;
    const output = new Writable({
        write(chunk, _encoding, done) {
            if (hideInput) {
                done();
                return;
            }
            process.stdout.write(chunk, done);
        }
    });
    const terminal = createInterface({ input: process.stdin, output, terminal: true, historySize: 0 });
    const cancellation = new AbortController();
    terminal.on("SIGINT", () => cancellation.abort());
    const ask = (prompt: string) => terminal.question(prompt, { signal: cancellation.signal });

    try {
        const name = await ask("Name: ");
        const email = await ask("Email: ");
        process.stdout.write("Password (hidden): ");
        hideInput = true;
        const password = await ask("");
        return registerUserSchema.safeParse({ name, email, password });
    } finally {
        if (hideInput) process.stdout.write("\n");
        terminal.close();
    }
}

async function createSuperAdmin() {
    const account = await readAccountDetails();
    if (!account.success) {
        for (const issue of account.error.issues) console.error(issue.message);
        process.exitCode = 1;
        return;
    }

    const { name, email, password } = account.data;
    const repository = new UserRepository();
    await repository.createUser({
        name,
        email,
        password: await bcrypt.hash(password, 12),
        role: "SUPER_ADMIN",
        isVerified: true,
        isActive: true
    });

    console.log("Super admin created successfully.");
}

createSuperAdmin()
    .catch(error => {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
            console.error("An account with this email already exists.");
        } else if (error instanceof Error && error.name === "AbortError") {
            console.error("Super admin creation cancelled.");
        } else if (!process.stdin.isTTY || !process.stdout.isTTY) {
            console.error("Run this command in an interactive terminal.");
        } else {
            console.error("Could not create the super admin. Check the database connection and migration status.");
        }
        process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
