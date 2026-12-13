BEGIN;

CREATE TABLE "RefreshSession" (
    "id" UUID NOT NULL,
    "userId" INTEGER NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    CONSTRAINT "RefreshSession_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "RefreshSession_userId_fkey" FOREIGN KEY ("userId")
        REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "RefreshToken" (
    "digest" VARCHAR(64) NOT NULL,
    "sessionId" UUID NOT NULL,
    "consumedAt" TIMESTAMP(3),
    CONSTRAINT "RefreshToken_pkey" PRIMARY KEY ("digest"),
    CONSTRAINT "RefreshToken_sessionId_fkey" FOREIGN KEY ("sessionId")
        REFERENCES "RefreshSession"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "RefreshSession_userId_idx" ON "RefreshSession"("userId");
CREATE INDEX "RefreshSession_expiresAt_idx" ON "RefreshSession"("expiresAt");
CREATE INDEX "RefreshToken_sessionId_idx" ON "RefreshToken"("sessionId");

COMMIT;
