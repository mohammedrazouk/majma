import { config } from 'dotenv';
import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';

config({ path: resolve(process.cwd(), '../../.env') });

const prisma = new PrismaClient();

const initialCenters = [
  {
    id: 'demo-center-imam-nawawi',
    name: 'مجمع الإمام النووي للعلوم الشرعية والعربية',
    slug: 'imam-nawawi',
    classes: [
      {
        name: 'الصف الأول',
        sections: [
          ['الشعبة أ', 'BOYS'],
          ['الشعبة ب', 'GIRLS'],
        ],
      },
      {
        name: 'الصف الثاني',
        sections: [
          ['الشعبة أ', 'BOYS'],
          ['الشعبة ب', 'GIRLS'],
        ],
      },
      { name: 'الصف الثالث', sections: [['الشعبة أ', 'BOYS']] },
    ],
  },
  {
    id: 'demo-center-al-noor',
    name: 'مركز النور التعليمي',
    slug: 'al-noor',
    classes: [
      { name: 'التمهيدي', sections: [['الشعبة أ', 'BOYS']] },
      {
        name: 'الصف الأول',
        sections: [
          ['الشعبة أ', 'GIRLS'],
          ['الشعبة ب', 'BOYS'],
        ],
      },
    ],
  },
] as const;

async function seed() {
  for (const centerData of initialCenters) {
    const center = await prisma.center.upsert({
      where: { slug: centerData.slug },
      create: {
        id: centerData.id,
        name: centerData.name,
        slug: centerData.slug,
      },
      update: { name: centerData.name },
    });

    for (const classData of centerData.classes) {
      const schoolClass = await prisma.schoolClass.upsert({
        where: {
          centerId_name: { centerId: center.id, name: classData.name },
        },
        create: { centerId: center.id, name: classData.name },
        update: {},
      });

      for (const [sectionName, genderGroup] of classData.sections) {
        await prisma.section.upsert({
          where: {
            classId_name: { classId: schoolClass.id, name: sectionName },
          },
          create: {
            classId: schoolClass.id,
            name: sectionName,
            genderGroup,
          },
          update: { genderGroup },
        });
      }
    }

    if (centerData.slug === 'imam-nawawi') {
      const sampleStudents = [
        {
          id: 'demo-student-boy',
          firstName: 'طالب تجريبي',
          fatherName: 'أحمد',
          surname: 'اختبار',
          motherName: 'أم تجريبية',
          gender: 'MALE',
          sectionName: 'الشعبة أ',
          birthDate: new Date('2015-03-15T00:00:00.000Z'),
        },
        {
          id: 'demo-student-girl',
          firstName: 'طالبة تجريبية',
          fatherName: 'محمد',
          surname: 'اختبار',
          motherName: 'أم تجريبية',
          gender: 'FEMALE',
          sectionName: 'الشعبة ب',
          birthDate: new Date('2016-06-20T00:00:00.000Z'),
        },
      ] as const;

      const schoolClass = await prisma.schoolClass.findUniqueOrThrow({
        where: {
          centerId_name: { centerId: center.id, name: 'الصف الأول' },
        },
      });

      for (const sampleStudent of sampleStudents) {
        const section = await prisma.section.findUniqueOrThrow({
          where: {
            classId_name: { classId: schoolClass.id, name: sampleStudent.sectionName },
          },
        });
        const fullName = [
          sampleStudent.firstName,
          sampleStudent.fatherName,
          sampleStudent.surname,
        ].join(' ');

        await prisma.student.upsert({
          where: { id: sampleStudent.id },
          create: {
            id: sampleStudent.id,
            centerId: center.id,
            sectionId: section.id,
            fullName,
            firstName: sampleStudent.firstName,
            fatherName: sampleStudent.fatherName,
            surname: sampleStudent.surname,
            motherName: sampleStudent.motherName,
            birthDate: sampleStudent.birthDate,
            birthPlace: 'دمشق',
            gender: sampleStudent.gender,
            residence: 'عنوان تجريبي',
            guardianPhone: '0000000000',
            notes: 'بيانات تجريبية غير حقيقية',
          },
          update: {
            sectionId: section.id,
            fullName,
            firstName: sampleStudent.firstName,
            fatherName: sampleStudent.fatherName,
            surname: sampleStudent.surname,
            motherName: sampleStudent.motherName,
            birthDate: sampleStudent.birthDate,
            birthPlace: 'دمشق',
            gender: sampleStudent.gender,
            residence: 'عنوان تجريبي',
            guardianPhone: '0000000000',
            notes: 'بيانات تجريبية غير حقيقية',
          },
        });
      }
    }
  }
}

seed()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
