import { Router } from 'express';
import {
  centerSchema,
  classSectionSchema,
  formatStudentFullName,
  studentApplicationSchema,
  studentUpdateSchema,
} from '@mjma/shared';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { hashPassword } from '../auth/password';
import { getAuthContext } from '../auth/context';
import { env } from '../config/env';
import { prisma } from '../db/prisma';
import { asyncHandler, getRouteParam } from '../middleware/async-handler';
import {
  requireAuthenticated,
  requireCenterAccess,
  requireGlobalAdmin,
} from '../middleware/require-auth';

export const centersRouter = Router();
centersRouter.use(requireAuthenticated);

centersRouter.get(
  '/',
  asyncHandler(async (_request, response) => {
    const auth = getAuthContext(_request);
    const centerWhere = auth?.role === 'CENTER_SUPERVISOR' ? { id: auth.centerId } : undefined;
    const centers = await prisma.center.findMany({
      where: centerWhere,
      orderBy: { name: 'asc' },
    });
    response.status(200).json({ data: centers });
  }),
);

centersRouter.post(
  '/',
  requireGlobalAdmin,
  asyncHandler(async (request, response) => {
    const parsed = centerSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({
        error: { code: 'INVALID_CENTER', message: 'أدخل اسم المركز ومعرّف رابط صحيحًا.' },
      });
      return;
    }

    try {
      const center = await prisma.center.create({ data: parsed.data });
      response.status(201).json({ data: center });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        response.status(409).json({
          error: { code: 'CENTER_SLUG_EXISTS', message: 'رابط هذا المركز مستخدم مسبقًا.' },
        });
        return;
      }
      throw error;
    }
  }),
);

const supervisorSchema = z.object({
  username: z.string().trim().min(3).max(120),
  password: z.string().min(12).max(200).optional(),
});

centersRouter.get(
  '/:centerId/supervisor',
  requireGlobalAdmin,
  asyncHandler(async (request, response) => {
    const centerId = getRouteParam(request.params.centerId);
    if (!centerId) {
      response.status(400).json({
        error: { code: 'INVALID_CENTER_ID', message: 'معرّف المركز غير صالح.' },
      });
      return;
    }

    const center = await prisma.center.findUnique({
      where: { id: centerId },
      select: { id: true },
    });
    if (!center) {
      response.status(404).json({
        error: { code: 'CENTER_NOT_FOUND', message: 'المركز المطلوب غير موجود.' },
      });
      return;
    }

    const supervisor = await prisma.centerSupervisor.findUnique({
      where: { centerId },
      select: { username: true },
    });
    response.status(200).json({ data: supervisor });
  }),
);

centersRouter.put(
  '/:centerId/supervisor',
  requireGlobalAdmin,
  asyncHandler(async (request, response) => {
    const centerId = getRouteParam(request.params.centerId);
    if (!centerId) {
      response.status(400).json({
        error: { code: 'INVALID_CENTER_ID', message: 'معرّف المركز غير صالح.' },
      });
      return;
    }

    const parsed = supervisorSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({
        error: {
          code: 'INVALID_SUPERVISOR',
          message: 'أدخل اسم مستخدم صحيحًا وكلمة مرور من 12 حرفًا على الأقل.',
        },
      });
      return;
    }
    if (parsed.data.username === env.ADMIN_USERNAME) {
      response.status(409).json({
        error: {
          code: 'SUPERVISOR_USERNAME_EXISTS',
          message: 'اسم المستخدم مرتبط بحساب مشرف آخر.',
        },
      });
      return;
    }

    const center = await prisma.center.findUnique({
      where: { id: centerId },
      select: { id: true },
    });
    if (!center) {
      response.status(404).json({
        error: { code: 'CENTER_NOT_FOUND', message: 'المركز المطلوب غير موجود.' },
      });
      return;
    }

    const existingSupervisor = await prisma.centerSupervisor.findUnique({
      where: { centerId },
      select: { id: true },
    });
    if (!existingSupervisor && !parsed.data.password) {
      response.status(400).json({
        error: {
          code: 'SUPERVISOR_PASSWORD_REQUIRED',
          message: 'أدخل كلمة مرور لإنشاء حساب المشرف.',
        },
      });
      return;
    }

    try {
      let supervisor;
      if (existingSupervisor) {
        const passwordHash = parsed.data.password
          ? await hashPassword(parsed.data.password)
          : undefined;
        supervisor = await prisma.centerSupervisor.update({
          where: { centerId },
          data: {
            username: parsed.data.username,
            ...(passwordHash ? { passwordHash } : {}),
          },
          select: { username: true },
        });
      } else {
        const password = parsed.data.password;
        if (!password) {
          response.status(400).json({
            error: {
              code: 'SUPERVISOR_PASSWORD_REQUIRED',
              message: 'أدخل كلمة مرور لإنشاء حساب المشرف.',
            },
          });
          return;
        }
        supervisor = await prisma.centerSupervisor.create({
          data: {
            centerId,
            username: parsed.data.username,
            passwordHash: await hashPassword(password),
          },
          select: { username: true },
        });
      }
      response.status(200).json({ data: supervisor });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        response.status(409).json({
          error: {
            code: 'SUPERVISOR_USERNAME_EXISTS',
            message: 'اسم المستخدم مرتبط بحساب مشرف آخر.',
          },
        });
        return;
      }
      throw error;
    }
  }),
);

centersRouter.patch(
  '/:centerId',
  requireGlobalAdmin,
  asyncHandler(async (request, response) => {
    const centerId = getRouteParam(request.params.centerId);
    if (!centerId) {
      response.status(400).json({
        error: { code: 'INVALID_CENTER_ID', message: 'معرّف المركز غير صالح.' },
      });
      return;
    }

    const parsed = centerSchema.pick({ name: true }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({
        error: { code: 'INVALID_CENTER', message: 'أدخل اسم المركز بشكل صحيح.' },
      });
      return;
    }

    const center = await prisma.center.update({
      where: { id: centerId },
      data: { name: parsed.data.name },
    });
    response.status(200).json({ data: center });
  }),
);

centersRouter.delete(
  '/:centerId',
  requireGlobalAdmin,
  asyncHandler(async (request, response) => {
    const centerId = getRouteParam(request.params.centerId);
    if (!centerId) {
      response.status(400).json({
        error: { code: 'INVALID_CENTER_ID', message: 'معرّف المركز غير صالح.' },
      });
      return;
    }

    try {
      const result = await prisma.$transaction(
        async (transaction) => {
          const center = await transaction.center.findUnique({
            where: { id: centerId },
            include: {
              _count: {
                select: {
                  students: true,
                  studentApplications: true,
                  classes: true,
                  employees: true,
                  employeeApplications: true,
                },
              },
            },
          });
          if (!center) return { error: 'CENTER_NOT_FOUND' as const };
          if (Object.values(center._count).some((count) => count > 0)) {
            return { error: 'CENTER_HAS_DATA' as const };
          }

          await transaction.center.delete({ where: { id: centerId } });
          return { centerId };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );

      if ('error' in result && result.error) {
        const errors = {
          CENTER_NOT_FOUND: {
            status: 404,
            code: 'CENTER_NOT_FOUND',
            message: 'المركز المطلوب غير موجود.',
          },
          CENTER_HAS_DATA: {
            status: 409,
            code: 'CENTER_HAS_DATA',
            message: 'لا يمكن حذف مركز لديه بيانات مرتبطة.',
          },
        } as const;
        const error =
          result.error === 'CENTER_NOT_FOUND' ? errors.CENTER_NOT_FOUND : errors.CENTER_HAS_DATA;
        response.status(error.status).json({
          error: { code: error.code, message: error.message },
        });
        return;
      }

      response.status(200).json({ data: { id: result.centerId } });
    } catch (requestError) {
      if (
        requestError instanceof Prisma.PrismaClientKnownRequestError &&
        requestError.code === 'P2034'
      ) {
        response.status(409).json({
          error: {
            code: 'CENTER_CHANGED',
            message: 'تغيرت بيانات المركز أثناء الحذف. حدّث الصفحة ثم حاول مجددًا.',
          },
        });
        return;
      }
      throw requestError;
    }
  }),
);

centersRouter.get(
  '/:centerId/class-sections',
  requireCenterAccess,
  asyncHandler(async (request, response) => {
    const centerId = getRouteParam(request.params.centerId);
    if (!centerId) {
      response.status(400).json({
        error: { code: 'INVALID_CENTER_ID', message: 'معرّف المركز غير صالح.' },
      });
      return;
    }

    const classes = await prisma.schoolClass.findMany({
      where: { centerId, isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        sections: {
          where: { isActive: true },
          orderBy: { name: 'asc' },
          include: {
            _count: {
              select: { students: { where: { isActive: true } } },
            },
          },
        },
      },
    });

    response.status(200).json({
      data: classes.flatMap((schoolClass) =>
        schoolClass.sections.map((section) => ({
          id: section.id,
          className: schoolClass.name,
          classSerialNumber: schoolClass.serialNumber,
          sectionName: section.name,
          genderGroup: section.genderGroup,
          studentCount: section._count.students,
          capacity: section.capacity,
        })),
      ),
    });
  }),
);

centersRouter.post(
  '/:centerId/class-sections',
  requireGlobalAdmin,
  asyncHandler(async (request, response) => {
    const centerId = getRouteParam(request.params.centerId);
    if (!centerId) {
      response.status(400).json({
        error: { code: 'INVALID_CENTER_ID', message: 'معرّف المركز غير صالح.' },
      });
      return;
    }

    const parsed = classSectionSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({
        error: { code: 'INVALID_CLASS_SECTION', message: 'أدخل اسم الصف والشعبة وحدد النوع.' },
      });
      return;
    }

    try {
      const section = await prisma.$transaction(async (transaction) => {
        const schoolClass = await transaction.schoolClass.upsert({
          where: {
            centerId_name: {
              centerId,
              name: parsed.data.className,
            },
          },
          create: {
            centerId,
            name: parsed.data.className,
          },
          update: {},
        });
        return transaction.section.create({
          data: {
            classId: schoolClass.id,
            name: parsed.data.sectionName,
            genderGroup: parsed.data.genderGroup,
          },
          include: { schoolClass: true },
        });
      });

      response.status(201).json({
        data: {
          id: section.id,
          className: section.schoolClass.name,
          classSerialNumber: section.schoolClass.serialNumber,
          sectionName: section.name,
          genderGroup: section.genderGroup,
          studentCount: 0,
          capacity: section.capacity,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        response.status(409).json({
          error: { code: 'CLASS_SECTION_EXISTS', message: 'هذا الصف والشعبة مسجلان مسبقًا.' },
        });
        return;
      }
      throw error;
    }
  }),
);

centersRouter.get(
  '/:centerId/students',
  requireCenterAccess,
  asyncHandler(async (request, response) => {
    const centerId = getRouteParam(request.params.centerId);
    if (!centerId) {
      response.status(400).json({
        error: { code: 'INVALID_CENTER_ID', message: 'معرّف المركز غير صالح.' },
      });
      return;
    }

    const students = await prisma.student.findMany({
      where: { centerId },
      orderBy: { createdAt: 'desc' },
      include: { section: { include: { schoolClass: true } } },
    });
    response.status(200).json({
      data: students.map((student) => ({
        id: student.id,
        serialNumber: student.serialNumber,
        centerId: student.centerId,
        fullName: student.fullName,
        firstName: student.firstName ?? student.fullName,
        fatherName: student.fatherName ?? '',
        surname: student.surname ?? '',
        motherName: student.motherName ?? '',
        birthDate: student.birthDate?.toISOString().slice(0, 10) ?? '',
        birthPlace: student.birthPlace ?? '',
        gender: student.gender,
        residence: student.residence ?? student.birthGovernorate ?? '',
        guardianPhone: student.guardianPhone,
        notes: student.notes,
        isOrphan: student.isOrphan,
        fatherIsMartyr: student.fatherIsMartyr,
        illness: student.illness,
        fatherProfession: student.fatherProfession,
        photoDataUrl: student.photoDataUrl,
        registrationDocumentDataUrl: student.registrationDocumentDataUrl,
        isActive: student.isActive,
        className: student.section.schoolClass.name,
        sectionName: student.section.name,
        joinedAt: student.createdAt.toISOString(),
      })),
    });
  }),
);

centersRouter.get(
  '/students/export',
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
    if (
      auth?.role === 'CENTER_SUPERVISOR' &&
      centerIds.some((centerId) => centerId !== auth.centerId)
    ) {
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

    const students = await prisma.student.findMany({
      where: { centerId: { in: centerIds } },
      orderBy: { serialNumber: 'asc' },
      select: {
        serialNumber: true,
        centerId: true,
        fullName: true,
        firstName: true,
        fatherName: true,
        surname: true,
        motherName: true,
        birthDate: true,
        birthPlace: true,
        birthGovernorate: true,
        gender: true,
        residence: true,
        guardianPhone: true,
        notes: true,
        isOrphan: true,
        fatherIsMartyr: true,
        illness: true,
        fatherProfession: true,
        isActive: true,
        createdAt: true,
        center: { select: { name: true, serialNumber: true } },
        section: {
          select: {
            name: true,
            schoolClass: { select: { name: true } },
          },
        },
      },
    });

    response.status(200).json({
      data: students.map((student) => ({
        serialNumber: student.serialNumber,
        centerId: student.centerId,
        centerSerialNumber: student.center.serialNumber,
        centerName: student.center.name,
        fullName: student.fullName,
        firstName: student.firstName ?? student.fullName,
        fatherName: student.fatherName ?? '',
        surname: student.surname ?? '',
        motherName: student.motherName ?? '',
        birthDate: student.birthDate?.toISOString().slice(0, 10) ?? '',
        birthPlace: student.birthPlace ?? '',
        birthGovernorate: student.birthGovernorate ?? '',
        gender: student.gender,
        residence: student.residence ?? '',
        guardianPhone: student.guardianPhone,
        notes: student.notes ?? '',
        isOrphan: student.isOrphan,
        fatherIsMartyr: student.fatherIsMartyr,
        illness: student.illness,
        fatherProfession: student.fatherProfession ?? '',
        isActive: student.isActive,
        className: student.section.schoolClass.name,
        sectionName: student.section.name,
        joinedAt: student.createdAt.toISOString().slice(0, 10),
      })),
    });
  }),
);

centersRouter.post(
  '/:centerId/students',
  requireGlobalAdmin,
  asyncHandler(async (request, response) => {
    const centerId = getRouteParam(request.params.centerId);
    if (!centerId) {
      response.status(400).json({
        error: { code: 'INVALID_CENTER_ID', message: 'معرّف المركز غير صالح.' },
      });
      return;
    }

    const parsed = z
      .intersection(studentApplicationSchema, z.object({ sectionId: z.string().min(1) }))
      .safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({
        error: { code: 'INVALID_STUDENT', message: 'تحقق من بيانات الطالب والشعبة المحددة.' },
      });
      return;
    }

    try {
      const result = await prisma.$transaction(
        async (transaction) => {
          const section = await transaction.section.findFirst({
            where: {
              id: parsed.data.sectionId,
              isActive: true,
              schoolClass: { centerId, isActive: true },
            },
            include: {
              _count: {
                select: { students: { where: { isActive: true } } },
              },
            },
          });
          if (!section) return { error: 'INVALID_SECTION' as const };

          const expectedGroup = parsed.data.gender === 'MALE' ? 'BOYS' : 'GIRLS';
          if (section.genderGroup !== expectedGroup) {
            return { error: 'SECTION_GENDER_MISMATCH' as const };
          }
          if (section.capacity !== null && section._count.students >= section.capacity) {
            return { error: 'SECTION_FULL' as const };
          }

          const student = await transaction.student.create({
            data: {
              centerId,
              sectionId: section.id,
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
              photoDataUrl: parsed.data.photoDataUrl,
              registrationDocumentDataUrl: parsed.data.registrationDocumentDataUrl,
            },
          });
          return { student };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );

      if ('error' in result && result.error) {
        const errors = {
          INVALID_SECTION: {
            status: 400,
            code: 'INVALID_SECTION',
            message: 'الشعبة المحددة لا تتبع المركز الحالي.',
          },
          SECTION_GENDER_MISMATCH: {
            status: 409,
            code: 'SECTION_GENDER_MISMATCH',
            message: 'يجب اختيار شعبة من النوع المطابق لجنس الطالب.',
          },
          SECTION_FULL: {
            status: 409,
            code: 'SECTION_FULL',
            message: 'الشعبة المحددة وصلت إلى سعتها القصوى.',
          },
        } as const;
        const error = errors[result.error];
        response.status(error.status).json({
          error: { code: error.code, message: error.message },
        });
        return;
      }

      response
        .status(201)
        .json({
          data: {
            id: result.student.id,
            serialNumber: result.student.serialNumber,
            fullName: result.student.fullName,
          },
        });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
        response.status(409).json({
          error: {
            code: 'STUDENT_DATA_CHANGED',
            message: 'تغيرت بيانات الشعبة أثناء الإضافة. حدّث الصفحة ثم حاول مجددًا.',
          },
        });
        return;
      }
      throw error;
    }
  }),
);

centersRouter.patch(
  '/:centerId/students/:studentId',
  requireCenterAccess,
  asyncHandler(async (request, response) => {
    const centerId = getRouteParam(request.params.centerId);
    const studentId = getRouteParam(request.params.studentId);
    if (!centerId || !studentId) {
      response.status(400).json({
        error: { code: 'INVALID_STUDENT_ID', message: 'معرّف الطالب غير صالح.' },
      });
      return;
    }

    const parsed = studentUpdateSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({
        error: { code: 'INVALID_STUDENT', message: 'تحقق من بيانات الطالب المدخلة.' },
      });
      return;
    }

    const student = await prisma.student.findFirst({
      where: { id: studentId, centerId },
      select: { id: true },
    });
    if (!student) {
      response.status(404).json({
        error: { code: 'STUDENT_NOT_FOUND', message: 'الطالب المطلوب غير موجود في هذا المركز.' },
      });
      return;
    }

    const updatedStudent = await prisma.student.update({
      where: { id: student.id },
      data: {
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
        ...(parsed.data.isOrphan !== undefined ? { isOrphan: parsed.data.isOrphan } : {}),
        ...(parsed.data.fatherIsMartyr !== undefined
          ? { fatherIsMartyr: parsed.data.fatherIsMartyr }
          : {}),
        ...(parsed.data.illness !== undefined ? { illness: parsed.data.illness } : {}),
        ...(parsed.data.fatherProfession !== undefined
          ? { fatherProfession: parsed.data.fatherProfession || null }
          : {}),
        ...(parsed.data.photoDataUrl ? { photoDataUrl: parsed.data.photoDataUrl } : {}),
      },
    });
    response
      .status(200)
      .json({ data: { id: updatedStudent.id, fullName: updatedStudent.fullName } });
  }),
);

centersRouter.post(
  '/:centerId/students/:studentId/deactivate',
  requireCenterAccess,
  asyncHandler(async (request, response) => {
    const centerId = getRouteParam(request.params.centerId);
    const studentId = getRouteParam(request.params.studentId);
    if (!centerId || !studentId) {
      response.status(400).json({
        error: { code: 'INVALID_STUDENT_ID', message: 'معرّف الطالب غير صالح.' },
      });
      return;
    }

    const result = await prisma.student.updateMany({
      where: { id: studentId, centerId },
      data: { isActive: false },
    });
    if (result.count !== 1) {
      response.status(404).json({
        error: { code: 'STUDENT_NOT_FOUND', message: 'الطالب المطلوب غير موجود في هذا المركز.' },
      });
      return;
    }

    response.status(200).json({ data: { id: studentId, isActive: false } });
  }),
);

centersRouter.post(
  '/:centerId/students/:studentId/activate',
  requireCenterAccess,
  asyncHandler(async (request, response) => {
    const centerId = getRouteParam(request.params.centerId);
    const studentId = getRouteParam(request.params.studentId);
    if (!centerId || !studentId) {
      response.status(400).json({
        error: { code: 'INVALID_STUDENT_ID', message: 'معرّف الطالب غير صالح.' },
      });
      return;
    }

    const parsed = z.object({ sectionId: z.string().min(1) }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({
        error: { code: 'INVALID_SECTION', message: 'اختر صفًا وشعبة صالحة لتفعيل الطالب.' },
      });
      return;
    }

    try {
      const result = await prisma.$transaction(
        async (transaction) => {
          const student = await transaction.student.findFirst({
            where: { id: studentId, centerId },
            select: { id: true, gender: true, isActive: true },
          });
          if (!student) return { error: 'STUDENT_NOT_FOUND' as const };
          if (student.isActive) return { error: 'STUDENT_ALREADY_ACTIVE' as const };

          const section = await transaction.section.findFirst({
            where: {
              id: parsed.data.sectionId,
              isActive: true,
              schoolClass: { centerId, isActive: true },
            },
            include: {
              _count: {
                select: { students: { where: { isActive: true } } },
              },
            },
          });
          if (!section) return { error: 'INVALID_SECTION' as const };

          const expectedGroup =
            student.gender === 'MALE' ? 'BOYS' : student.gender === 'FEMALE' ? 'GIRLS' : null;
          if (!expectedGroup || section.genderGroup !== expectedGroup) {
            return { error: 'SECTION_GENDER_MISMATCH' as const };
          }
          if (section.capacity !== null && section._count.students >= section.capacity) {
            return { error: 'SECTION_FULL' as const };
          }

          await transaction.student.update({
            where: { id: student.id },
            data: { isActive: true, sectionId: section.id },
          });
          return { studentId: student.id, sectionId: section.id };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );

      if ('error' in result && result.error) {
        const errors = {
          STUDENT_NOT_FOUND: {
            status: 404,
            code: 'STUDENT_NOT_FOUND',
            message: 'الطالب المطلوب غير موجود في هذا المركز.',
          },
          STUDENT_ALREADY_ACTIVE: {
            status: 409,
            code: 'STUDENT_ALREADY_ACTIVE',
            message: 'الطالب مفعل بالفعل.',
          },
          INVALID_SECTION: {
            status: 400,
            code: 'INVALID_SECTION',
            message: 'الشعبة المحددة لا تتبع المركز الحالي أو أنها متوقفة.',
          },
          SECTION_GENDER_MISMATCH: {
            status: 409,
            code: 'SECTION_GENDER_MISMATCH',
            message: 'يجب اختيار شعبة من النوع المطابق لجنس الطالب.',
          },
          SECTION_FULL: {
            status: 409,
            code: 'SECTION_FULL',
            message: 'الشعبة المحددة وصلت إلى سعتها القصوى.',
          },
        } as const;
        const error = errors[result.error];
        response.status(error.status).json({
          error: { code: error.code, message: error.message },
        });
        return;
      }

      response.status(200).json({ data: { id: result.studentId, isActive: true } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
        response.status(409).json({
          error: {
            code: 'STUDENT_DATA_CHANGED',
            message: 'تغيرت بيانات الشعبة أثناء التفعيل. حدّث الصفحة ثم حاول مجددًا.',
          },
        });
        return;
      }
      throw error;
    }
  }),
);

centersRouter.get(
  '/:centerId/student-applications',
  requireCenterAccess,
  asyncHandler(async (request, response) => {
    const centerId = getRouteParam(request.params.centerId);
    if (!centerId) {
      response.status(400).json({
        error: { code: 'INVALID_CENTER_ID', message: 'معرّف المركز غير صالح.' },
      });
      return;
    }

    const applications = await prisma.studentApplication.findMany({
      where: { centerId, status: 'PENDING' },
      orderBy: { createdAt: 'asc' },
      take: 50,
    });
    response.status(200).json({
      data: applications.map((application) => ({
        id: application.id,
        centerId: application.centerId,
        fullName: application.fullName,
        firstName: application.firstName ?? application.fullName,
        fatherName: application.fatherName ?? '',
        surname: application.surname ?? '',
        motherName: application.motherName ?? '',
        birthDate: application.birthDate?.toISOString().slice(0, 10) ?? '',
        birthPlace: application.birthPlace ?? '',
        gender: application.gender,
        residence: application.residence ?? '',
        guardianPhone: application.guardianPhone,
        notes: application.notes,
        isOrphan: application.isOrphan,
        fatherIsMartyr: application.fatherIsMartyr,
        illness: application.illness,
        fatherProfession: application.fatherProfession,
        requestedGrade: application.requestedGrade,
        photoDataUrl: application.photoDataUrl,
        registrationDocumentDataUrl: application.registrationDocumentDataUrl,
        createdAt: application.createdAt.toISOString(),
      })),
    });
  }),
);

centersRouter.post(
  '/:centerId/student-applications/:applicationId/assign',
  requireCenterAccess,
  asyncHandler(async (request, response) => {
    const centerId = getRouteParam(request.params.centerId);
    const applicationId = getRouteParam(request.params.applicationId);
    if (!centerId || !applicationId) {
      response.status(400).json({
        error: { code: 'INVALID_APPLICATION', message: 'معرّف طلب الطالب غير صالح.' },
      });
      return;
    }

    const parsed = z.object({ sectionId: z.string().min(1) }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({
        error: { code: 'INVALID_SECTION', message: 'اختر شعبة صالحة قبل اعتماد الطالب.' },
      });
      return;
    }

    try {
      const result = await prisma.$transaction(
        async (transaction) => {
          const application = await transaction.studentApplication.findFirst({
            where: { id: applicationId, centerId, status: 'PENDING' },
          });
          if (!application) return { error: 'APPLICATION_NOT_FOUND' as const };

          const section = await transaction.section.findFirst({
            where: {
              id: parsed.data.sectionId,
              isActive: true,
              schoolClass: { centerId: application.centerId, isActive: true },
            },
            include: {
              _count: {
                select: { students: { where: { isActive: true } } },
              },
            },
          });
          if (!section) return { error: 'INVALID_SECTION' as const };

          const expectedGroup =
            application.gender === 'MALE'
              ? 'BOYS'
              : application.gender === 'FEMALE'
                ? 'GIRLS'
                : null;
          if (!expectedGroup || section.genderGroup !== expectedGroup) {
            return { error: 'SECTION_GENDER_MISMATCH' as const };
          }
          if (section.capacity !== null && section._count.students >= section.capacity) {
            return { error: 'SECTION_FULL' as const };
          }

          const updatedApplication = await transaction.studentApplication.updateMany({
            where: { id: application.id, status: 'PENDING' },
            data: { status: 'APPROVED' },
          });
          if (updatedApplication.count !== 1) return { error: 'APPLICATION_NOT_FOUND' as const };

          const createdStudent = await transaction.student.create({
            data: {
              centerId: application.centerId,
              sectionId: section.id,
              sourceApplicationId: application.id,
              fullName: application.fullName,
              firstName: application.firstName,
              fatherName: application.fatherName,
              surname: application.surname,
              motherName: application.motherName,
              birthDate: application.birthDate,
              birthPlace: application.birthPlace,
              birthGovernorate: application.birthGovernorate,
              gender: application.gender,
              residence: application.residence,
              guardianPhone: application.guardianPhone,
              notes: application.notes,
              isOrphan: application.isOrphan,
              fatherIsMartyr: application.fatherIsMartyr,
              illness: application.illness,
              fatherProfession: application.fatherProfession,
              photoDataUrl: application.photoDataUrl,
              registrationDocumentDataUrl: application.registrationDocumentDataUrl,
            },
          });
          return { student: createdStudent };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );

      if ('error' in result) {
        const errors = {
          APPLICATION_NOT_FOUND: {
            status: 404,
            code: 'APPLICATION_NOT_FOUND',
            message: 'طلب الطالب غير موجود أو تمت مراجعته.',
          },
          INVALID_SECTION: {
            status: 400,
            code: 'INVALID_SECTION',
            message: 'الشعبة المحددة لا تتبع المركز الحالي.',
          },
          SECTION_GENDER_MISMATCH: {
            status: 409,
            code: 'SECTION_GENDER_MISMATCH',
            message: 'يجب اختيار شعبة من النوع المطابق لجنس الطالب.',
          },
          SECTION_FULL: {
            status: 409,
            code: 'SECTION_FULL',
            message: 'الشعبة المحددة وصلت إلى سعتها القصوى.',
          },
        } as const;
        let error: (typeof errors)[keyof typeof errors];
        switch (result.error) {
          case 'APPLICATION_NOT_FOUND':
            error = errors.APPLICATION_NOT_FOUND;
            break;
          case 'INVALID_SECTION':
            error = errors.INVALID_SECTION;
            break;
          case 'SECTION_GENDER_MISMATCH':
            error = errors.SECTION_GENDER_MISMATCH;
            break;
          case 'SECTION_FULL':
            error = errors.SECTION_FULL;
            break;
          default:
            throw new Error(`Unexpected student placement result: ${result.error}`);
        }
        response.status(error.status).json({
          error: { code: error.code, message: error.message },
        });
        return;
      }

      response
        .status(201)
        .json({
          data: {
            id: result.student.id,
            serialNumber: result.student.serialNumber,
            fullName: result.student.fullName,
          },
        });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === 'P2002' || error.code === 'P2034')
      ) {
        response.status(409).json({
          error: {
            code: 'APPLICATION_ALREADY_APPROVED',
            message: 'تمت مراجعة الطلب أو تغيرت سعة الشعبة. حدّث القائمة وحاول مجددًا.',
          },
        });
        return;
      }
      throw error;
    }
  }),
);
