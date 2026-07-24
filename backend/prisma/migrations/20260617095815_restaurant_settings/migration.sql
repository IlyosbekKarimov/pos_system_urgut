-- AlterTable
ALTER TABLE "restaurants" ADD COLUMN     "currency" VARCHAR(10) NOT NULL DEFAULT 'soʻm',
ADD COLUMN     "service_percent" INTEGER NOT NULL DEFAULT 10;
