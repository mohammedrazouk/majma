CREATE TYPE "StudentGender" AS ENUM ('MALE', 'FEMALE');

ALTER TABLE "Student"
ADD COLUMN "gender" "StudentGender",
ADD COLUMN "residence" VARCHAR(240),
ADD COLUMN "notes" TEXT,
ADD COLUMN "photoDataUrl" TEXT;

ALTER TABLE "StudentApplication"
ADD COLUMN "gender" "StudentGender",
ADD COLUMN "residence" VARCHAR(240),
ADD COLUMN "notes" TEXT,
ADD COLUMN "photoDataUrl" TEXT;
