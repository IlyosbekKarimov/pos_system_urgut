-- AlterTable
ALTER TABLE "menu_items" ADD COLUMN     "image_url" VARCHAR(500);

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "restaurant_id" DROP NOT NULL;
