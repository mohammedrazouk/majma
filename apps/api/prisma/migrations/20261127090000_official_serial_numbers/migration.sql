ALTER TABLE "Center" ADD COLUMN "serialNumber" SERIAL NOT NULL;
CREATE UNIQUE INDEX "Center_serialNumber_key" ON "Center"("serialNumber");

ALTER TABLE "SchoolClass" ADD COLUMN "serialNumber" SERIAL NOT NULL;
CREATE UNIQUE INDEX "SchoolClass_serialNumber_key" ON "SchoolClass"("serialNumber");

ALTER TABLE "Student" ADD COLUMN "serialNumber" SERIAL NOT NULL;
CREATE UNIQUE INDEX "Student_serialNumber_key" ON "Student"("serialNumber");

ALTER TABLE "EmployeeProfile" ADD COLUMN "serialNumber" SERIAL NOT NULL;
CREATE UNIQUE INDEX "EmployeeProfile_serialNumber_key" ON "EmployeeProfile"("serialNumber");

CREATE FUNCTION prevent_serial_number_update() RETURNS TRIGGER AS $$
BEGIN
    IF NEW."serialNumber" IS DISTINCT FROM OLD."serialNumber"
       AND current_setting('mjma.allow_serial_number_update', true) IS DISTINCT FROM 'on' THEN
        RAISE EXCEPTION 'serial numbers are immutable'
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "Center_serialNumber_immutable"
BEFORE UPDATE OF "serialNumber" ON "Center"
FOR EACH ROW EXECUTE FUNCTION prevent_serial_number_update();

CREATE TRIGGER "SchoolClass_serialNumber_immutable"
BEFORE UPDATE OF "serialNumber" ON "SchoolClass"
FOR EACH ROW EXECUTE FUNCTION prevent_serial_number_update();

CREATE TRIGGER "Student_serialNumber_immutable"
BEFORE UPDATE OF "serialNumber" ON "Student"
FOR EACH ROW EXECUTE FUNCTION prevent_serial_number_update();

CREATE TRIGGER "EmployeeProfile_serialNumber_immutable"
BEFORE UPDATE OF "serialNumber" ON "EmployeeProfile"
FOR EACH ROW EXECUTE FUNCTION prevent_serial_number_update();
