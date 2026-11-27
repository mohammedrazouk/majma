import { describe, expect, it } from 'vitest';
import {
  employeeApplicationSchema,
  publicStudentApplicationSchema,
  REGISTRATION_DOCUMENT_MAX_BYTES,
  STUDENT_PHOTO_MAX_BYTES,
  studentApplicationSchema,
  studentUpdateSchema,
} from '@mjma/shared';

const validApplication = {
  firstName: 'ليان',
  fatherName: 'سامر',
  surname: 'الخطيب',
  motherName: 'رنا فؤاد',
  birthDate: '2015-07-26',
  birthPlace: 'دمشق',
  gender: 'FEMALE',
  residence: 'المزة، دمشق',
  guardianPhone: '٠٩٥٥ ٧٨٩ ٠١٢',
  notes: 'يرجى التواصل مساءً',
};

const imageDataUrl = (byteCount: number) =>
  `data:image/png;base64,${Buffer.alloc(byteCount).toString('base64')}`;
const validApplicationWithDocument = {
  ...validApplication,
  requestedGrade: 1,
  registrationDocumentDataUrl: imageDataUrl(5),
};
const validEmployeeApplication = {
  firstName: 'ليان',
  fatherName: 'سامر',
  surname: 'الخطيب',
  motherName: 'رنا فؤاد',
  gender: 'FEMALE',
  birthPlace: 'دمشق',
  birthDate: '1995-07-26',
  residence: 'المزة، دمشق',
  phone: '٠٩٥٥ ٧٨٩ ٠١٢',
  email: 'layan@example.com',
  academicQualification: 'BACHELORS',
  academicSpecialization: 'الشريعة الإسلامية',
  universityName: 'جامعة دمشق',
  quranControlMode: 'PARTIAL',
  quranControlledParts: 12,
  quranMemorizedParts: 20,
  hasQuranIjazah: true,
  quranIjazahParts: 5,
  currentWork: 'مدرسة',
  shariaExperience: 'خبرة في تدريس العلوم الشرعية.',
  identityDocumentDataUrl: imageDataUrl(5),
  academicCertificateDataUrl: imageDataUrl(5),
};

describe('student application validation', () => {
  it('requires identity and academic documents but permits omitting a personal photo', () => {
    expect(employeeApplicationSchema.safeParse(validEmployeeApplication).success).toBe(true);
    expect(
      employeeApplicationSchema.safeParse({
        ...validEmployeeApplication,
        identityDocumentDataUrl: undefined,
      }).success,
    ).toBe(false);
    expect(
      employeeApplicationSchema.safeParse({
        ...validEmployeeApplication,
        academicCertificateDataUrl: undefined,
      }).success,
    ).toBe(false);
  });

  it('validates Quran control, memorization, and ijazah counts independently', () => {
    expect(
      employeeApplicationSchema.safeParse({
        ...validEmployeeApplication,
        quranControlMode: 'FULL_CERTIFICATE',
        quranControlledParts: 30,
        quranMemorizedParts: 24,
        hasQuranIjazah: true,
        quranIjazahParts: 3,
      }).success,
    ).toBe(true);
    expect(
      employeeApplicationSchema.safeParse({
        ...validEmployeeApplication,
        quranControlMode: 'FULL_CERTIFICATE',
        quranControlledParts: 29,
      }).success,
    ).toBe(false);
    expect(
      employeeApplicationSchema.safeParse({
        ...validEmployeeApplication,
        hasQuranIjazah: false,
        quranIjazahParts: 5,
      }).success,
    ).toBe(false);
  });

  it('allows editing student details without re-uploading the registration document', () => {
    expect(studentUpdateSchema.safeParse(validApplication).success).toBe(true);
    expect(
      studentUpdateSchema.safeParse({
        ...validApplication,
        photoDataUrl: imageDataUrl(STUDENT_PHOTO_MAX_BYTES + 1),
      }).success,
    ).toBe(false);
  });

  it('does not accept a serial number as editable student input', () => {
    const result = studentUpdateSchema.safeParse({
      ...validApplication,
      serialNumber: 9001,
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).not.toHaveProperty('serialNumber');
  });

  it('accepts the registration fields and an optional supported image', () => {
    expect(
      studentApplicationSchema.safeParse({
        ...validApplicationWithDocument,
        photoDataUrl: 'data:image/png;base64,ZmFrZQ==',
      }).success,
    ).toBe(true);
    expect(studentApplicationSchema.safeParse(validApplicationWithDocument).success).toBe(true);
    expect(studentApplicationSchema.safeParse(validApplication).success).toBe(false);
  });

  it('defaults the additional public registration answers and validates their values', () => {
    const result = publicStudentApplicationSchema.safeParse(validApplicationWithDocument);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.isOrphan).toBe(false);
      expect(result.data.fatherIsMartyr).toBe(false);
      expect(result.data.illness).toBe('لا يوجد');
      expect(result.data.fatherProfession).toBe('');
    }

    expect(
      publicStudentApplicationSchema.safeParse({
        ...validApplicationWithDocument,
        isOrphan: 'false',
      }).success,
    ).toBe(false);
    expect(
      publicStudentApplicationSchema.safeParse({
        ...validApplicationWithDocument,
        illness: '',
      }).success,
    ).toBe(false);
  });

  it('requires a requested school grade from first through sixth', () => {
    expect(
      publicStudentApplicationSchema.safeParse({
        ...validApplicationWithDocument,
        requestedGrade: 6,
      }).success,
    ).toBe(true);
    for (const requestedGrade of [undefined, 0, 7, 1.5]) {
      expect(
        publicStudentApplicationSchema.safeParse({
          ...validApplicationWithDocument,
          requestedGrade,
        }).success,
      ).toBe(false);
    }
  });

  it('rejects missing gender, invalid dates, and unsupported image formats', () => {
    const { gender: _gender, ...withoutGender } = validApplicationWithDocument;
    expect(studentApplicationSchema.safeParse(withoutGender).success).toBe(false);
    expect(
      studentApplicationSchema.safeParse({
        ...validApplicationWithDocument,
        birthDate: '2015-02-30',
      }).success,
    ).toBe(false);
    expect(
      studentApplicationSchema.safeParse({
        ...validApplicationWithDocument,
        photoDataUrl: 'data:image/svg+xml;base64,PHN2Zz4=',
      }).success,
    ).toBe(false);
  });

  it('limits personal photos to 100 KB and requires an enrollment document up to 1 MB', () => {
    expect(
      studentApplicationSchema.safeParse({
        ...validApplicationWithDocument,
        photoDataUrl: imageDataUrl(STUDENT_PHOTO_MAX_BYTES),
      }).success,
    ).toBe(true);
    expect(
      studentApplicationSchema.safeParse({
        ...validApplicationWithDocument,
        photoDataUrl: imageDataUrl(STUDENT_PHOTO_MAX_BYTES + 1),
      }).success,
    ).toBe(false);

    expect(
      publicStudentApplicationSchema.safeParse({
        ...validApplicationWithDocument,
        registrationDocumentDataUrl: imageDataUrl(REGISTRATION_DOCUMENT_MAX_BYTES),
      }).success,
    ).toBe(true);
    expect(publicStudentApplicationSchema.safeParse(validApplication).success).toBe(false);
    expect(
      publicStudentApplicationSchema.safeParse({
        ...validApplicationWithDocument,
        registrationDocumentDataUrl: imageDataUrl(REGISTRATION_DOCUMENT_MAX_BYTES + 1),
      }).success,
    ).toBe(false);
  });
});
