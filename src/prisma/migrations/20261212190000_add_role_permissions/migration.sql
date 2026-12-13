BEGIN;

CREATE TYPE "PermissionCode" AS ENUM ('MANAGE_ADMINS', 'MANAGE_USERS');

CREATE TABLE "AccessRole" (
    "code" "Role" NOT NULL,
    CONSTRAINT "AccessRole_pkey" PRIMARY KEY ("code")
);

CREATE TABLE "Permission" (
    "code" "PermissionCode" NOT NULL,
    CONSTRAINT "Permission_pkey" PRIMARY KEY ("code")
);

CREATE TABLE "RolePermission" (
    "roleCode" "Role" NOT NULL,
    "permissionCode" "PermissionCode" NOT NULL,
    CONSTRAINT "RolePermission_pkey" PRIMARY KEY ("roleCode", "permissionCode"),
    CONSTRAINT "RolePermission_roleCode_fkey"
        FOREIGN KEY ("roleCode") REFERENCES "AccessRole"("code") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "RolePermission_permissionCode_fkey"
        FOREIGN KEY ("permissionCode") REFERENCES "Permission"("code") ON DELETE CASCADE ON UPDATE CASCADE
);

INSERT INTO "AccessRole" ("code") VALUES ('SUPER_ADMIN'), ('ADMIN'), ('USER');
INSERT INTO "Permission" ("code") VALUES ('MANAGE_ADMINS'), ('MANAGE_USERS');
INSERT INTO "RolePermission" ("roleCode", "permissionCode")
VALUES ('SUPER_ADMIN', 'MANAGE_ADMINS'), ('ADMIN', 'MANAGE_USERS');

ALTER TABLE "User"
    ADD CONSTRAINT "User_role_fkey"
    FOREIGN KEY ("role") REFERENCES "AccessRole"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
