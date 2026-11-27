CREATE TYPE "GenderGroup" AS ENUM ('BOYS', 'GIRLS');

ALTER TABLE "Section"
ADD COLUMN "genderGroup" "GenderGroup";
