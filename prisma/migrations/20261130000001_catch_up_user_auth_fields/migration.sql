-- Catch-up: these were added to existing databases without a migration.
-- Every statement is safe to run where they already exist.

-- AlterTable
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "passwordHash" TEXT,
ADD COLUMN IF NOT EXISTS "resetToken" TEXT,
ADD COLUMN IF NOT EXISTS "resetTokenExpiry" TIMESTAMP(3),
ALTER COLUMN "preferredLanguage" SET DEFAULT 'br';

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "User_resetToken_key" ON "User"("resetToken");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "UserProgress_userId_idx" ON "UserProgress"("userId");
