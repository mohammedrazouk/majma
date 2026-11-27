import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { employeeApplicationSchema, formatStudentFullName } from '@mjma/shared';
import { prisma } from '../db/prisma';
import { asyncHandler, getRouteParam } from '../middleware/async-handler';
import { requireAuthenticated, requireGlobalAdmin } from '../middleware/require-auth';

export const employeeApplicationsRouter = Router();
employeeApplicationsRouter.use(requireAuthenticated, requireGlobalAdmin);

type ApprovalResult =
  | { error: 'APPLICATION_NOT_FOUND' | 'APPLICATION_INCOMPLETE' }
  | { profile: { id: string; serialNumber: number; fullName: string } };

employeeApplicationsRouter.get(
  '/',
  asyncHandler(async (_request, response) => {
    const applications = await prisma.employeeApplication.findMany({
      where: { status: 'PENDING' },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        fullName: true,
        phone: true,
        email: true,
        academicQualification: true,
        academicSpecialization: true,
        createdAt: true,
      },
    });
    response.status(200).json({ data: applications });
  }),
);

employeeApplicationsRouter.get(
  '/:applicationId',
  asyncHandler(async (request, response) => {
    const applicationId = getRouteParam(request.params.applicationId);
    if (!applicationId) {
      response.status(400).json({
        error: { code: 'INVALID_APPLICATION', message: 'معرّف طلب التوظيف غير صالح.' },
      });
      return;
    }

    const application = await prisma.employeeApplication.findUnique({
      where: { id: applicationId },
    });
    if (!application) {
      response.status(404).json({
        error: { code: 'APPLICATION_NOT_FOUND', message: 'طلب التوظيف غير موجود.' },
      });
      return;
    }

    response.status(200).json({ data: application });
  }),
);

employeeApplicationsRouter.post(
  '/:applicationId/reject',
  asyncHandler(async (request, response) => {
    const applicationId = getRouteParam(request.params.applicationId);
    if (!applicationId) {
      response.status(400).json({
        error: { code: 'INVALID_APPLICATION', message: 'معرّف طلب التوظيف غير صالح.' },
      });
      return;
    }

    const updated = await prisma.employeeApplication.updateMany({
      where: { id: applicationId, status: 'PENDING' },
      data: { status: 'REJECTED' },
    });
    if (updated.count !== 1) {
      response.status(404).json({
        error: { code: 'APPLICATION_NOT_FOUND', message: 'طلب التوظيف غير موجود أو تمت مراجعته.' },
      });
      return;
    }

    response.status(200).json({ data: { id: applicationId, status: 'REJECTED' } });
  }),
);

employeeApplicationsRouter.post(
  '/:applicationId/approve',
  asyncHandler(async (request, response) => {
    const applicationId = getRouteParam(request.params.applicationId);
    if (!applicationId) {
      response.status(400).json({
        error: { code: 'INVALID_APPLICATION', message: 'معرّف طلب التوظيف غير صالح.' },
      });
      return;
    }

    const result = await prisma.$transaction(
      async (transaction): Promise<ApprovalResult> => {
        const application = await transaction.employeeApplication.findFirst({
          where: { id: applicationId, status: 'PENDING' },
        });
        if (!application) return { error: 'APPLICATION_NOT_FOUND' as const };

        const parsed = employeeApplicationSchema.safeParse({
          firstName: application.firstName,
          fatherName: application.fatherName,
          surname: application.surname,
          motherName: application.motherName,
          gender: application.gender,
          birthPlace: application.birthPlace,
          birthDate: application.birthDate?.toISOString().slice(0, 10),
          residence: application.residence,
          phone: application.phone,
          email: application.email,
          academicQualification: application.academicQualification,
          academicSpecialization: application.academicSpecialization,
          universityName: application.universityName,
          quranControlMode: application.quranControlMode,
          quranControlledParts: application.quranControlledParts,
          quranMemorizedParts: application.quranMemorizedParts,
          hasQuranIjazah: application.hasQuranIjazah,
          quranIjazahParts: application.quranIjazahParts,
          currentWork: application.currentWork,
          shariaExperience: application.shariaExperience,
          maritalStatus: application.maritalStatus ?? undefined,
          childrenCount: application.childrenCount ?? undefined,
          wifeFullName: application.wifeFullName ?? undefined,
          nationalNumber: application.nationalNumber ?? undefined,
          photoDataUrl: application.photoDataUrl ?? undefined,
          identityDocumentDataUrl: application.identityDocumentDataUrl,
          academicCertificateDataUrl: application.academicCertificateDataUrl,
        });
        if (!parsed.success) return { error: 'APPLICATION_INCOMPLETE' as const };

        const updated = await transaction.employeeApplication.updateMany({
          where: { id: application.id, status: 'PENDING' },
          data: { status: 'APPROVED' },
        });
        if (updated.count !== 1) return { error: 'APPLICATION_NOT_FOUND' as const };

        const profile = await transaction.employeeProfile.create({
          data: {
            sourceApplicationId: application.id,
            fullName: formatStudentFullName(parsed.data),
            firstName: parsed.data.firstName,
            fatherName: parsed.data.fatherName,
            surname: parsed.data.surname,
            motherName: parsed.data.motherName,
            gender: parsed.data.gender,
            birthPlace: parsed.data.birthPlace,
            birthDate: new Date(`${parsed.data.birthDate}T00:00:00.000Z`),
            residence: parsed.data.residence,
            phone: parsed.data.phone,
            email: parsed.data.email,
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
            wifeFullName: parsed.data.wifeFullName,
            nationalNumber: parsed.data.nationalNumber,
            photoDataUrl: parsed.data.photoDataUrl,
            identityDocumentDataUrl: parsed.data.identityDocumentDataUrl,
            academicCertificateDataUrl: parsed.data.academicCertificateDataUrl,
          },
          select: { id: true, serialNumber: true, fullName: true },
        });
        return { profile };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    if ('error' in result) {
      const errors = {
        APPLICATION_NOT_FOUND: {
          status: 404,
          code: 'APPLICATION_NOT_FOUND',
          message: 'طلب التوظيف غير موجود أو تمت مراجعته.',
        },
        APPLICATION_INCOMPLETE: {
          status: 409,
          code: 'APPLICATION_INCOMPLETE',
          message: 'لا يمكن اعتماد هذا الطلب لوجود بيانات قديمة أو ناقصة.',
        },
      } as const;
      const error = errors[result.error];
      response.status(error.status).json({ error: { code: error.code, message: error.message } });
      return;
    }

    response.status(200).json({ data: result.profile });
  }),
);
