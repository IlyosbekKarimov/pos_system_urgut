-- CreateEnum
CREATE TYPE "SubscriptionType" AS ENUM ('MONTHLY', 'YEARLY', 'LIFETIME');

-- AlterTable
ALTER TABLE "restaurants" ADD COLUMN     "subscription_type" "SubscriptionType" NOT NULL DEFAULT 'MONTHLY',
ALTER COLUMN "expires_at" DROP NOT NULL;
