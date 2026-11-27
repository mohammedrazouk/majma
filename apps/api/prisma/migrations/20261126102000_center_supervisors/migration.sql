CREATE TABLE "CenterSupervisor" (
    "id" TEXT NOT NULL,
    "centerId" TEXT NOT NULL,
    "username" VARCHAR(120) NOT NULL,
    "passwordHash" VARCHAR(180) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CenterSupervisor_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CenterSupervisor_centerId_key" ON "CenterSupervisor"("centerId");
CREATE UNIQUE INDEX "CenterSupervisor_username_key" ON "CenterSupervisor"("username");

ALTER TABLE "CenterSupervisor"
ADD CONSTRAINT "CenterSupervisor_centerId_fkey"
FOREIGN KEY ("centerId") REFERENCES "Center"("id") ON DELETE CASCADE ON UPDATE CASCADE;
