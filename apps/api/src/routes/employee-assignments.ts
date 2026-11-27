import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { canAccessCenter } from '../auth/access';
import { getAuthContext } from '../auth/context';
import { prisma } from '../db/prisma';
import { asyncHandler, getRouteParam } from '../middleware/async-handler';
import { requireAuthenticated, requireCenterAccess } from '../middleware/require-auth';

export const employeeAssignmentsRouter = Router();
employeeAssignmentsRouter.use(requireAuthenticated);

employeeAssignmentsRouter.get(
  '/employees/export',
  asyncHandler(async (request, response) => {
    const parsedCenterIds = z
      .array(z.string().trim().min(1).max(64))
      .min(1)
      .max(100)
      .safeParse(
        typeof request.query.centerIds === 'string'
          ? [request.query.centerIds]
          : request.query.centerIds,
      );
    if (!parsedCenterIds.success) {
      response.status(400).json({
        error: { code: 'INVALID_CENTER_IDS', message: 'اختر مركزًا واحدًا على الأقل.' },
      });
      return;
    }

    const centerIds = [...new Set(parsedCenterIds.data)];
    const auth = getAuthContext(request);
    if (!auth || centerIds.some((centerId) => !canAccessCenter(auth, centerId))) {
      response.status(403).json({
        error: {
          code: 'CENTER_ACCESS_DENIED',
          message: 'لا تملك صلاحية الوصول إلى بيانات أحد المراكز المحددة.',
        },
      });
      return;
    }

    const centers = await prisma.center.findMany({
      where: { id: { in: centerIds } },
      select: { id: true },
    });
    if (centers.length !== centerIds.length) {
      response.status(404).json({
        error: { code: 'CENTER_NOT_FOUND', message: 'أحد المراكز المحددة غير موجود.' },
      });
      return;
    }

    const employees = await prisma.employee.findMany({
      where: { centerId: { in: centerIds } },
      orderBy: [{ centerId: 'asc' }, { fullName: 'asc' }],
      select: {
        fullName: true,
        phone: true,
        email: true,
        createdAt: true,
        center: { select: { name: true, serialNumber: true } },
        department: { select: { name: true } },
        employeeProfile: {
          select: {
            serialNumber: true,
            firstName: true,
            fatherName: true,
            surname: true,
            motherName: true,
            gender: true,
            birthPlace: true,
            birthDate: true,
            residence: true,
            phone: true,
            email: true,
            academicQualification: true,
            academicSpecialization: true,
            universityName: true,
            quranControlMode: true,
            quranControlledParts: true,
            quranMemorizedParts: true,
            hasQuranIjazah: true,
            quranIjazahParts: true,
            currentWork: true,
            shariaExperience: true,
            maritalStatus: true,
            childrenCount: true,
            wifeFullName: true,
            nationalNumber: true,
            isActive: true,
          },
        },
      },
    });

    response.status(200).json({
      data: employees.map((employee) => ({
        serialNumber: employee.employeeProfile?.serialNumber ?? null,
        centerSerialNumber: employee.center.serialNumber,
        centerName: employee.center.name,
        departmentName: employee.department?.name ?? '',
        fullName: employee.fullName,
        firstName: employee.employeeProfile?.firstName ?? '',
        fatherName: employee.employeeProfile?.fatherName ?? '',
        surname: employee.employeeProfile?.surname ?? '',
        motherName: employee.employeeProfile?.motherName ?? '',
        gender: employee.employeeProfile?.gender ?? null,
        birthPlace: employee.employeeProfile?.birthPlace ?? '',
        birthDate: employee.employeeProfile?.birthDate?.toISOString().slice(0, 10) ?? '',
        residence: employee.employeeProfile?.residence ?? '',
        phone: employee.employeeProfile?.phone ?? employee.phone,
        email: employee.employeeProfile?.email ?? employee.email ?? '',
        academicQualification: employee.employeeProfile?.academicQualification ?? null,
        academicSpecialization: employee.employeeProfile?.academicSpecialization ?? '',
        universityName: employee.employeeProfile?.universityName ?? '',
        quranControlMode: employee.employeeProfile?.quranControlMode ?? null,
        quranControlledParts: employee.employeeProfile?.quranControlledParts ?? null,
        quranMemorizedParts: employee.employeeProfile?.quranMemorizedParts ?? null,
        hasQuranIjazah: employee.employeeProfile?.hasQuranIjazah ?? null,
        quranIjazahParts: employee.employeeProfile?.quranIjazahParts ?? null,
        currentWork: employee.employeeProfile?.currentWork ?? '',
        shariaExperience: employee.employeeProfile?.shariaExperience ?? '',
        maritalStatus: employee.employeeProfile?.maritalStatus ?? null,
        childrenCount: employee.employeeProfile?.childrenCount ?? null,
        wifeFullName: employee.employeeProfile?.wifeFullName ?? '',
        nationalNumber: employee.employeeProfile?.nationalNumber ?? '',
        isActive: employee.employeeProfile?.isActive ?? true,
        joinedAt: employee.createdAt.toISOString().slice(0, 10),
      })),
    });
  }),
);

employeeAssignmentsRouter.get(
  '/:centerId/available-employees',
  requireCenterAccess,
  asyncHandler(async (request, response) => {
    const centerId = getRouteParam(request.params.centerId);
    if (!centerId) {
      response.status(400).json({
        error: { code: 'INVALID_CENTER_ID', message: 'معرّف المركز غير صالح.' },
      });
      return;
    }

    const profiles = await prisma.employeeProfile.findMany({
      where: {
        isActive: true,
        centerEmployees: { none: { centerId } },
      },
      orderBy: { fullName: 'asc' },
      select: {
        id: true,
        serialNumber: true,
        fullName: true,
        phone: true,
        email: true,
        academicQualification: true,
        academicSpecialization: true,
      },
    });
    response.status(200).json({ data: profiles });
  }),
);

employeeAssignmentsRouter.get(
  '/:centerId/employees',
  requireCenterAccess,
  asyncHandler(async (request, response) => {
    const centerId = getRouteParam(request.params.centerId);
    if (!centerId) {
      response.status(400).json({
        error: { code: 'INVALID_CENTER_ID', message: 'معرّف المركز غير صالح.' },
      });
      return;
    }

    const employees = await prisma.employee.findMany({
      where: { centerId },
      orderBy: { fullName: 'asc' },
      include: {
        department: { select: { id: true, name: true } },
        employeeProfile: { select: { serialNumber: true } },
      },
    });
    response.status(200).json({
      data: employees.map(({ employeeProfile, ...employee }) => ({
        ...employee,
        serialNumber: employeeProfile?.serialNumber ?? null,
      })),
    });
  }),
);

const employeeAssignmentSchema = z.object({
  employeeProfileId: z.string().min(1),
  departmentId: z.string().min(1).optional(),
});

employeeAssignmentsRouter.post(
  '/:centerId/employees',
  requireCenterAccess,
  asyncHandler(async (request, response) => {
    const centerId = getRouteParam(request.params.centerId);
    if (!centerId) {
      response.status(400).json({
        error: { code: 'INVALID_CENTER_ID', message: 'معرّف المركز غير صالح.' },
      });
      return;
    }

    const parsed = employeeAssignmentSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({
        error: { code: 'INVALID_EMPLOYEE', message: 'اختر موظفًا صالحًا.' },
      });
      return;
    }

    const profile = await prisma.employeeProfile.findFirst({
      where: { id: parsed.data.employeeProfileId, isActive: true },
      select: { id: true, serialNumber: true, fullName: true, phone: true, email: true },
    });
    if (!profile) {
      response.status(404).json({
        error: { code: 'EMPLOYEE_PROFILE_NOT_FOUND', message: 'الموظف غير متاح للإسناد.' },
      });
      return;
    }

    if (parsed.data.departmentId) {
      const department = await prisma.department.findFirst({
        where: { id: parsed.data.departmentId, centerId },
        select: { id: true },
      });
      if (!department) {
        response.status(400).json({
          error: { code: 'INVALID_DEPARTMENT', message: 'القسم المحدد لا يتبع هذا المركز.' },
        });
        return;
      }
    }

    try {
      const employee = await prisma.employee.create({
        data: {
          centerId,
          departmentId: parsed.data.departmentId,
          employeeProfileId: profile.id,
          fullName: profile.fullName,
          phone: profile.phone,
          email: profile.email,
        },
        include: { department: { select: { id: true, name: true } } },
      });
      response.status(201).json({
        data: { ...employee, serialNumber: profile.serialNumber },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        response.status(409).json({
          error: {
            code: 'EMPLOYEE_ALREADY_ASSIGNED',
            message: 'هذا الموظف مضاف إلى المركز مسبقًا.',
          },
        });
        return;
      }
      throw error;
    }
  }),
);
