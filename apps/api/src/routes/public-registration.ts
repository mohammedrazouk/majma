import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  formatStudentFullName,
  publicEmployeeApplicationSchema,
  publicStudentApplicationSchema,
} from '@mjma/shared';
import { asyncHandler, getRouteParam } from '../middleware/async-handler';
import { prisma } from '../db/prisma';

export const publicRegistrationRouter = Router();

publicRegistrationRouter.post(
  '/employee-applications',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 12,
    standardHeaders: true,
    legacyHeaders: false,
  }),
  asyncHandler(async (request, response) => {
    const parsed = publicEmployeeApplicationSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({
        error: {
          code: 'INVALID_EMPLOYEE_APPLICATION',
          message: 'تحقق من الحقول المطلوبة وصحة البيانات المدخلة.',
        },
      });
      return;
    }

    const application = await prisma.employeeApplication.create({
      data: {
        fullName: formatStudentFullName(parsed.data),
        phone: parsed.data.phone,
        email: parsed.data.email,
        firstName: parsed.data.firstName,
        fatherName: parsed.data.fatherName,
        surname: parsed.data.surname,
        motherName: parsed.data.motherName,
        gender: parsed.data.gender,
        birthPlace: parsed.data.birthPlace,
        birthDate: new Date(`${parsed.data.birthDate}T00:00:00.000Z`),
        residence: parsed.data.residence,
        academicQualification: parsed.data.academicQualification,
        academicSpecialization: parsed.data.academicSpecialization,
        universityName: parsed.data.universityName,
        quranControlMode: parsed.data.quranControlMode,
        quranControlledParts: parsed.data.quranControlledParts,
        quranMemorizedParts: parsed.data.quranMemorizedParts,
        hasQuranIjazah: parsed.data.hasQuranIjazah,
        quranIjazahParts: parsed.data.quranIjazahParts,
        currentWork: parsed.data.currentWork,
        shariaExperience: parsed.data.shariaExperience,
        maritalStatus: parsed.data.maritalStatus,
        childrenCount: parsed.data.childrenCount,
        wifeFullName: parsed.data.wifeFullName || null,
        nationalNumber: parsed.data.nationalNumber,
        photoDataUrl: parsed.data.photoDataUrl,
        identityDocumentDataUrl: parsed.data.identityDocumentDataUrl,
        academicCertificateDataUrl: parsed.data.academicCertificateDataUrl,
      },
      select: { id: true, status: true },
    });

    response.status(201).json({ data: application });
  }),
);

publicRegistrationRouter.get(
  '/centers/:slug',
  asyncHandler(async (request, response) => {
    const slug = getRouteParam(request.params.slug);
    if (!slug) {
      response.status(400).json({
        error: { code: 'INVALID_CENTER_SLUG', message: 'رابط المركز غير صالح.' },
      });
      return;
    }

    const center = await prisma.center.findUnique({
      where: { slug },
      select: { id: true, name: true, slug: true },
    });

    if (!center) {
      response.status(404).json({
        error: { code: 'CENTER_NOT_FOUND', message: 'رابط التسجيل غير صالح أو المركز غير موجود.' },
      });
      return;
    }

    response.status(200).json({ data: center });
  }),
);

publicRegistrationRouter.post(
  '/centers/:slug/student-applications',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 12,
    standardHeaders: true,
    legacyHeaders: false,
  }),
  asyncHandler(async (request, response) => {
    const slug = getRouteParam(request.params.slug);
    if (!slug) {
      response.status(400).json({
        error: { code: 'INVALID_CENTER_SLUG', message: 'رابط المركز غير صالح.' },
      });
      return;
    }

    const parsed = publicStudentApplicationSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({
        error: {
          code: 'INVALID_STUDENT_APPLICATION',
          message: 'تحقق من الحقول المطلوبة وصحة البيانات المدخلة.',
        },
      });
      return;
    }

    const center = await prisma.center.findUnique({
      where: { slug },
      select: { id: true, name: true },
    });
    if (!center) {
      response.status(404).json({
        error: { code: 'CENTER_NOT_FOUND', message: 'رابط التسجيل غير صالح أو المركز غير موجود.' },
      });
      return;
    }

    const application = await prisma.studentApplication.create({
      data: {
        centerId: center.id,
        fullName: formatStudentFullName(parsed.data),
        firstName: parsed.data.firstName,
        fatherName: parsed.data.fatherName,
        surname: parsed.data.surname,
        motherName: parsed.data.motherName,
        birthDate: new Date(`${parsed.data.birthDate}T00:00:00.000Z`),
        birthPlace: parsed.data.birthPlace,
        gender: parsed.data.gender,
        residence: parsed.data.residence,
        guardianPhone: parsed.data.guardianPhone,
        notes: parsed.data.notes,
        isOrphan: parsed.data.isOrphan,
        fatherIsMartyr: parsed.data.fatherIsMartyr,
        illness: parsed.data.illness,
        fatherProfession: parsed.data.fatherProfession || null,
        requestedGrade: parsed.data.requestedGrade,
        photoDataUrl: parsed.data.photoDataUrl,
        registrationDocumentDataUrl: parsed.data.registrationDocumentDataUrl,
      },
      select: { id: true, status: true },
    });

    response.status(201).json({
      data: {
        id: application.id,
        centerName: center.name,
        status: application.status,
      },
    });
  }),
);
