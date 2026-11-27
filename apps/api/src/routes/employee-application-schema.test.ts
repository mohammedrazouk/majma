import { describe, expect, it } from 'vitest';
import {
  employeeApplicationSchema,
  publicEmployeeApplicationSchema,
} from '@mjma/shared';

const existingApplication = {
  firstName: 'محمد',
  fatherName: 'أحمد',
  surname: 'خالد',
  motherName: 'فاطمة',
  gender: 'MALE' as const,
  birthPlace: 'دمشق',
  birthDate: '1990-01-01',
  residence: 'دمشق',
  phone: '0991234567',
  email: 'test@example.com',
  academicQualification: 'BACHELORS' as const,
  academicSpecialization: 'الشريعة',
  universityName: 'جامعة دمشق',
  quranControlMode: 'PARTIAL' as const,
  quranControlledParts: 0,
  quranMemorizedParts: 0,
  hasQuranIjazah: false,
  quranIjazahParts: 0,
  currentWork: 'مدرس',
  shariaExperience: 'خبرة تدريس',
  identityDocumentDataUrl: 'data:image/png;base64,AAAA',
  academicCertificateDataUrl: 'data:image/png;base64,AAAA',
};

describe('employee application family information', () => {
  it('requires a national number and family status for new submissions', () => {
    const result = publicEmployeeApplicationSchema.safeParse({
      ...existingApplication,
      childrenCount: 0,
      maritalStatus: 'SINGLE',
      nationalNumber: '',
    });

    expect(result.success).toBe(false);
  });

  it('requires a wife full name for a married male applicant', () => {
    const result = publicEmployeeApplicationSchema.safeParse({
      ...existingApplication,
      childrenCount: 2,
      maritalStatus: 'MARRIED',
      nationalNumber: '00123456789',
      wifeFullName: '',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path[0] === 'wifeFullName')).toBe(true);
    }
  });

  it('requires at least three name parts for the wife', () => {
    const result = publicEmployeeApplicationSchema.safeParse({
      ...existingApplication,
      childrenCount: 2,
      maritalStatus: 'MARRIED',
      nationalNumber: '00123456789',
      wifeFullName: 'سعاد محمد',
    });

    expect(result.success).toBe(false);
  });

  it('accepts new family information and preserves approval of legacy applications', () => {
    const newSubmission = publicEmployeeApplicationSchema.safeParse({
      ...existingApplication,
      childrenCount: 2,
      maritalStatus: 'MARRIED',
      nationalNumber: '00123456789',
      wifeFullName: 'سعاد محمد علي',
    });

    expect(newSubmission.success).toBe(true);
    expect(employeeApplicationSchema.safeParse(existingApplication).success).toBe(true);
  });

  it('rejects a negative children count', () => {
    const result = publicEmployeeApplicationSchema.safeParse({
      ...existingApplication,
      childrenCount: -1,
      maritalStatus: 'SINGLE',
      nationalNumber: '00123456789',
    });

    expect(result.success).toBe(false);
  });
});
