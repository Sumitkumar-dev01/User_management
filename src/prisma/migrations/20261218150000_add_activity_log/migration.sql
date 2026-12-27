CREATE TYPE "ActivityAction" AS ENUM ('CREATED', 'UPDATED', 'DEACTIVATED');

CREATE TABLE "ActivityLog" (
    "id" SERIAL NOT NULL,
    "actorId" INTEGER NOT NULL,
    "actorEmail" TEXT NOT NULL,
    "actorRole" "Role" NOT NULL,
    "targetId" INTEGER NOT NULL,
    "targetRole" "Role" NOT NULL,
    "targetName" TEXT NOT NULL,
    "targetEmail" TEXT NOT NULL,
    "action" "ActivityAction" NOT NULL,
    "changes" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ActivityLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ActivityLog_targetRole_createdAt_id_idx" ON "ActivityLog"("targetRole", "createdAt", "id");
CREATE INDEX "ActivityLog_targetRole_targetId_createdAt_id_idx" ON "ActivityLog"("targetRole", "targetId", "createdAt", "id");
