ALTER TABLE "User" ADD COLUMN "phone" TEXT, ADD COLUMN "city" TEXT, ADD COLUMN "country" TEXT;

CREATE TABLE "ProfilePhoto" (
    "userId" INTEGER NOT NULL PRIMARY KEY,
    "contentType" TEXT NOT NULL,
    "bytes" BYTEA NOT NULL,
    CONSTRAINT "ProfilePhoto_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
