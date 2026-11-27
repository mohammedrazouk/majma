CREATE TYPE "MaritalStatus" AS ENUM ('SINGLE', 'MARRIED');

ALTER TABLE "EmployeeApplication"
ADD COLUMN "maritalStatus" "MaritalStatus",
ADD COLUMN "childrenCount" INTEGER,
ADD COLUMN "wifeFullName" VARCHAR(160),
ADD COLUMN "nationalNumber" VARCHAR(32);

ALTER TABLE "EmployeeProfile"
ADD COLUMN "maritalStatus" "MaritalStatus",
ADD COLUMN "childrenCount" INTEGER,
ADD COLUMN "wifeFullName" VARCHAR(160),
ADD COLUMN "nationalNumber" VARCHAR(32);
