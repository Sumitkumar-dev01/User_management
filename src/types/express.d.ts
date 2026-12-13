import type { PermissionCode, Role } from "../generated/prisma/client";

declare global {
    namespace Express {
        interface Request {
            permissions?: readonly PermissionCode[];
            user?: {
                id: number;
                email: string;
                role: Role;
            };
        }
    }
}

export {};