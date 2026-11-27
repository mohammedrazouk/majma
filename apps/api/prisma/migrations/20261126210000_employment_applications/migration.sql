CREATE TYPE "AcademicQualification" AS ENUM (
    'PRIMARY',
    'PREPARATORY',
    'SECONDARY',
    'INSTITUTE',
    'BACHELORS',
    'DIPLOMA',
    'MASTERS',
    'DOCTORATE'
);

CREATE TYPE "QuranControlMode" AS ENUM ('FULL_CERTIFICATE', 'PARTIAL');

ALTER TABLE "EmployeeApplication"
ALTER COLUMN "centerId" DROP NOT NULL,
ADD COLUMN "firstName" VARCHAR(160),
ADD COLUMN "fatherName" VARCHAR(160),
ADD COLUMN "surname" VARCHAR(160),
ADD COLUMN "motherName" VARCHAR(160),
ADD COLUMN "gender" "StudentGender",
ADD COLUMN "birthPlace" VARCHAR(120),
ADD COLUMN "birthDate" DATE,
ADD COLUMN "residence" VARCHAR(240),
ADD COLUMN "academicQualification" "AcademicQualification",
ADD COLUMN "academicSpecialization" VARCHAR(160),
ADD COLUMN "universityName" VARCHAR(180),
ADD COLUMN "quranControlMode" "QuranControlMode",
ADD COLUMN "quranControlledParts" INTEGER,
ADD COLUMN "quranMemorizedParts" INTEGER,
ADD COLUMN "hasQuranIjazah" BOOLEAN,
ADD COLUMN "quranIjazahParts" INTEGER,
ADD COLUMN "currentWork" VARCHAR(200),
ADD COLUMN "shariaExperience" TEXT,
ADD COLUMN "photoDataUrl" TEXT,
ADD COLUMN "identityDocumentDataUrl" TEXT,
ADD COLUMN "academicCertificateDataUrl" TEXT;

CREATE TABLE "EmployeeProfile" (
    "id" TEXT NOT NULL,
    "sourceApplicationId" TEXT,
    "fullName" VARCHAR(160) NOT NULL,
    "firstName" VARCHAR(160) NOT NULL,
    "fatherName" VARCHAR(160) NOT NULL,
    "surname" VARCHAR(160) NOT NULL,
    "motherName" VARCHAR(160) NOT NULL,
    "gender" "StudentGender" NOT NULL,
    "birthPlace" VARCHAR(120) NOT NULL,
    "birthDate" DATE NOT NULL,
    "residence" VARCHAR(240) NOT NULL,
    "phone" VARCHAR(30) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "academicQualification" "AcademicQualification" NOT NULL,
    "academicSpecialization" VARCHAR(160) NOT NULL,
    "universityName" VARCHAR(180) NOT NULL,
    "quranControlMode" "QuranControlMode" NOT NULL,
    "quranControlledParts" INTEGER NOT NULL,
    "quranMemorizedParts" INTEGER NOT NULL,
    "hasQuranIjazah" BOOLEAN NOT NULL,
    "quranIjazahParts" INTEGER NOT NULL,
    "currentWork" VARCHAR(200) NOT NULL,
    "shariaExperience" TEXT NOT NULL,
    "photoDataUrl" TEXT,
    "identityDocumentDataUrl" TEXT NOT NULL,
    "academicCertificateDataUrl" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "EmployeeProfile_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Employee"
ADD COLUMN "employeeProfileId" TEXT;

CREATE UNIQUE INDEX "EmployeeProfile_sourceApplicationId_key"
ON "EmployeeProfile"("sourceApplicationId");

CREATE INDEX "EmployeeProfile_fullName_idx"
ON "EmployeeProfile"("fullName");

CREATE UNIQUE INDEX "Employee_centerId_employeeProfileId_key"
ON "Employee"("centerId", "employeeProfileId");

ALTER TABLE "EmployeeProfile"
ADD CONSTRAINT "EmployeeProfile_sourceApplicationId_fkey"
FOREIGN KEY ("sourceApplicationId") REFERENCES "EmployeeApplication"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Employee"
ADD CONSTRAINT "Employee_employeeProfileId_fkey"
FOREIGN KEY ("employeeProfileId") REFERENCES "EmployeeProfile"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
