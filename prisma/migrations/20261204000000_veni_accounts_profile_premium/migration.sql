-- CreateEnum
CREATE TYPE "Tier" AS ENUM ('FREE', 'PREMIUM');

-- AlterTable
ALTER TABLE "User" DROP COLUMN "age",
DROP COLUMN "religion",
ADD COLUMN     "ageConfirmedAt" TIMESTAMP(3),
ADD COLUMN     "birthYear" INTEGER,
ADD COLUMN     "consentVersion" TEXT,
ADD COLUMN     "denomination" TEXT,
ADD COLUMN     "faithBackground" TEXT,
ADD COLUMN     "howHeard" TEXT,
ADD COLUMN     "marketingConsent" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "marketingConsentAt" TIMESTAMP(3),
ADD COLUMN     "premiumInterest" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "premiumSource" TEXT,
ADD COLUMN     "premiumUntil" TIMESTAMP(3),
ADD COLUMN     "profileUpdatedAt" TIMESTAMP(3),
ADD COLUMN     "termsAcceptedAt" TIMESTAMP(3),
ADD COLUMN     "tier" "Tier" NOT NULL DEFAULT 'FREE';

