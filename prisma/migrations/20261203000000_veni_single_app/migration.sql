-- Veni is the only app. Plans become "bible-in-a-year" (database) and
-- "revelation-study" (content file). Progress is keyed by plan slug.
-- Existing progress and selected plans are carried over; "prophetic" and
-- "classic" progress is dropped with those plans.

-- CreateTable
CREATE TABLE "PlanProgress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "plan" TEXT NOT NULL,
    "day" INTEGER NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlanProgress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PlanProgress_userId_idx" ON "PlanProgress"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PlanProgress_userId_plan_day_key" ON "PlanProgress"("userId", "plan", "day");

-- AddForeignKey
ALTER TABLE "PlanProgress" ADD CONSTRAINT "PlanProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable
ALTER TABLE "User" ADD COLUMN "selectedPlan" TEXT;

-- Data: old "bible" progress (English and Portuguese rows) -> "bible-in-a-year",
-- one row per user and day, keeping the earliest completion.
INSERT INTO "PlanProgress" ("id", "userId", "plan", "day", "completedAt")
SELECT 'mig_' || md5(up."userId" || ':' || dr."dayNumber"::text),
       up."userId", 'bible-in-a-year', dr."dayNumber", MIN(up."completedAt")
FROM "UserProgress" up
JOIN "DailyReading" dr ON dr."id" = up."readingId"
JOIN "Plan" p ON p."id" = dr."planId"
WHERE p."slug" = 'bible' AND dr."dayNumber" BETWEEN 1 AND 365
GROUP BY up."userId", dr."dayNumber";

-- Data: the plan a user was following.
UPDATE "User" u SET "selectedPlan" = 'bible-in-a-year'
FROM "Plan" p
WHERE p."id" = u."selectedPlanId" AND p."slug" = 'bible';

-- Everything worth keeping is copied above; clear the old table so plans can go.
DELETE FROM "UserProgress";

-- Data: keep the English "bible" plan as "bible-in-a-year"; remove every other plan.
UPDATE "Plan" SET "slug" = 'bible-in-a-year' WHERE "slug" = 'bible' AND "language" = 'en';
DELETE FROM "DailyReading" WHERE "planId" IN (
  SELECT "id" FROM "Plan" WHERE NOT ("slug" = 'bible-in-a-year' AND "language" = 'en')
);
DELETE FROM "Plan" WHERE NOT ("slug" = 'bible-in-a-year' AND "language" = 'en');

-- DropForeignKey
ALTER TABLE "DailyReading" DROP CONSTRAINT "DailyReading_planId_fkey";

-- DropForeignKey
ALTER TABLE "UserProgress" DROP CONSTRAINT "UserProgress_userId_fkey";

-- DropForeignKey
ALTER TABLE "UserProgress" DROP CONSTRAINT "UserProgress_readingId_fkey";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "selectedPlanId";

-- AlterTable
ALTER TABLE "DailyReading" DROP COLUMN "author",
DROP COLUMN "book",
DROP COLUMN "title";

-- DropTable
DROP TABLE "UserProgress";

-- AddForeignKey
ALTER TABLE "DailyReading" ADD CONSTRAINT "DailyReading_planId_fkey" FOREIGN KEY ("planId") REFERENCES "Plan"("id") ON DELETE CASCADE ON UPDATE CASCADE;
