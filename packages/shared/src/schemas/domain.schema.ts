import { z } from 'zod';

const nameSchema = z.string().trim().min(1).max(160);
const phoneSchema = z.string().trim().min(7).max(30);

export const centerSchema = z.object({
  name: nameSchema.max(120),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
});

export const departmentSchema = z.object({
  name: nameSchema.max(120),
});

export const schoolClassSchema = z.object({
  name: nameSchema.max(120),
  sortOrder: z.number().int().min(0).default(0),
});

export const genderGroupSchema = z.enum(['BOYS', 'GIRLS']);
export const studentGenderSchema = z.enum(['MALE', 'FEMALE']);
export const maritalStatusSchema = z.enum(['SINGLE', 'MARRIED']);
export const requestedSchoolGradeSchema = z.number().int().min(1).max(6);
export const academicQualificationSchema = z.enum([
  'PRIMARY',
  'PREPARATORY',
  'SECONDARY',
  'INSTITUTE',
  'BACHELORS',
  'DIPLOMA',
  'MASTERS',
  'DOCTORATE',
]);
export const quranControlModeSchema = z.enum(['FULL_CERTIFICATE', 'PARTIAL']);

export const STUDENT_PHOTO_MAX_BYTES = 100 * 1024;
export const REGISTRATION_DOCUMENT_MAX_BYTES = 1024 * 1024;

const imageDataUrlSchema = (maxBytes: number) =>
  z
    .string()
    .max(Math.ceil(maxBytes / 3) * 4 + 23)
    .regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/)
    .refine((value) => {
      const base64 = value.slice(value.indexOf(',') + 1);
      if (base64.length % 4 !== 0) return false;
      const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
      return Math.floor((base64.length * 3) / 4) - padding <= maxBytes;
    });

export const sectionSchema = z.object({
  name: nameSchema.max(120),
  capacity: z.number().int().positive().optional(),
  genderGroup: genderGroupSchema.optional(),
});

export const classSectionSchema = z.object({
  className: nameSchema.max(120),
  sectionName: nameSchema.max(120),
  genderGroup: genderGroupSchema,
});

const studentApplicationFields = z.object({
  firstName: nameSchema,
  fatherName: nameSchema,
  surname: nameSchema,
  motherName: nameSchema,
  birthDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((value) => {
      const date = new Date(`${value}T00:00:00.000Z`);
      return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
    }),
  birthPlace: nameSchema.max(120),
  gender: studentGenderSchema,
  residence: z.string().trim().min(1).max(240),
  guardianPhone: phoneSchema,
  notes: z.string().trim().max(1000).optional(),
  isOrphan: z.boolean().optional(),
  fatherIsMartyr: z.boolean().optional(),
  illness: z.string().trim().min(1).max(500).optional(),
  fatherProfession: z.string().trim().max(160).optional(),
  photoDataUrl: imageDataUrlSchema(STUDENT_PHOTO_MAX_BYTES).optional(),
  registrationDocumentDataUrl: imageDataUrlSchema(REGISTRATION_DOCUMENT_MAX_BYTES),
});

const validateStudentFullName = (
  student: { firstName: string; fatherName: string; surname: string },
  context: z.RefinementCtx,
) => {
  if (formatStudentFullName(student).length > 160) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'يجب ألا يتجاوز الاسم الثلاثي 160 حرفًا.',
      path: ['firstName'],
    });
  }
};

export const studentApplicationSchema =
  studentApplicationFields.superRefine(validateStudentFullName);

export const studentUpdateSchema = studentApplicationFields
  .omit({ registrationDocumentDataUrl: true })
  .superRefine(validateStudentFullName);

export const publicStudentApplicationSchema = studentApplicationFields
  .extend({
    requestedGrade: requestedSchoolGradeSchema,
    isOrphan: z.boolean().default(false),
    fatherIsMartyr: z.boolean().default(false),
    illness: z.string().trim().min(1).max(500).default('لا يوجد'),
    fatherProfession: z.string().trim().max(160).default(''),
    registrationDocumentDataUrl: imageDataUrlSchema(REGISTRATION_DOCUMENT_MAX_BYTES),
  })
  .superRefine(validateStudentFullName);

export function formatStudentFullName(names: {
  firstName: string;
  fatherName: string;
  surname: string;
}): string {
  return [names.firstName, names.fatherName, names.surname].filter(Boolean).join(' ');
}

const employeeApplicationFields = z.object({
  firstName: nameSchema,
  fatherName: nameSchema,
  surname: nameSchema,
  motherName: nameSchema,
  gender: studentGenderSchema,
  birthPlace: nameSchema.max(120),
  birthDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((value) => {
      const date = new Date(`${value}T00:00:00.000Z`);
      return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
    }),
  residence: z.string().trim().min(1).max(240),
  phone: phoneSchema,
  email: z.string().trim().email().max(254),
  academicQualification: academicQualificationSchema,
  academicSpecialization: nameSchema,
  universityName: nameSchema.max(180),
  quranControlMode: quranControlModeSchema,
  quranControlledParts: z.number().int().min(0).max(30),
  quranMemorizedParts: z.number().int().min(0).max(30),
  hasQuranIjazah: z.boolean(),
  quranIjazahParts: z.number().int().min(0).max(30),
  currentWork: nameSchema.max(200),
  shariaExperience: z.string().trim().min(1).max(3000),
  maritalStatus: maritalStatusSchema.optional(),
  childrenCount: z.number().int().min(0).optional(),
  wifeFullName: z.string().trim().max(160).optional(),
  nationalNumber: z.string().trim().min(1).max(32).optional(),
  photoDataUrl: imageDataUrlSchema(STUDENT_PHOTO_MAX_BYTES).optional(),
  identityDocumentDataUrl: imageDataUrlSchema(REGISTRATION_DOCUMENT_MAX_BYTES),
  academicCertificateDataUrl: imageDataUrlSchema(REGISTRATION_DOCUMENT_MAX_BYTES),
});

const validateEmployeeApplication = (
  application: z.infer<typeof employeeApplicationFields>,
  context: z.RefinementCtx,
) => {
  if (formatStudentFullName(application).length > 160) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'يجب ألا يتجاوز الاسم الثلاثي 160 حرفًا.',
      path: ['firstName'],
    });
  }

  if (
    application.quranControlMode === 'FULL_CERTIFICATE' &&
    application.quranControlledParts !== 30
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'شهادة ضبط كامل القرآن تعني ضبط الأجزاء الثلاثين.',
      path: ['quranControlledParts'],
    });
  }

  if (
    (application.hasQuranIjazah && application.quranIjazahParts < 1) ||
    (!application.hasQuranIjazah && application.quranIjazahParts !== 0)
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'أدخل عدد الأجزاء المجاز بها، أو اختر لا واجعل العدد صفرًا.',
      path: ['quranIjazahParts'],
    });
  }

  const wifeNameParts = application.wifeFullName?.trim().split(/\s+/) ?? [];
  if (
    application.maritalStatus === 'MARRIED' &&
    application.gender === 'MALE' &&
    wifeNameParts.length < 3
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'أدخل الاسم الثلاثي للزوجة.',
      path: ['wifeFullName'],
    });
  }
};

export const employeeApplicationSchema =
  employeeApplicationFields.superRefine(validateEmployeeApplication);

export const publicEmployeeApplicationSchema = employeeApplicationFields
  .extend({
    maritalStatus: maritalStatusSchema,
    childrenCount: z.number().int().min(0),
    nationalNumber: z.string().trim().min(1).max(32),
  })
  .superRefine(validateEmployeeApplication);

export type CenterInput = z.infer<typeof centerSchema>;
export type DepartmentInput = z.infer<typeof departmentSchema>;
export type SchoolClassInput = z.infer<typeof schoolClassSchema>;
export type SectionInput = z.infer<typeof sectionSchema>;
export type GenderGroup = z.infer<typeof genderGroupSchema>;
export type StudentGender = z.infer<typeof studentGenderSchema>;
export type MaritalStatus = z.infer<typeof maritalStatusSchema>;
export type ClassSectionInput = z.infer<typeof classSectionSchema>;
export type StudentApplicationInput = z.infer<typeof studentApplicationSchema>;
export type StudentUpdateInput = z.infer<typeof studentUpdateSchema>;
export type PublicStudentApplicationInput = z.infer<typeof publicStudentApplicationSchema>;
export type EmployeeApplicationInput = z.infer<typeof employeeApplicationSchema>;
export type PublicEmployeeApplicationInput = z.infer<typeof publicEmployeeApplicationSchema>;
export type AcademicQualification = z.infer<typeof academicQualificationSchema>;
export type QuranControlMode = z.infer<typeof quranControlModeSchema>;
