'use client';

import Link from 'next/link';
import { useCenters } from './centers-context';
import { useClassSections } from './class-sections-context';
import { useStudents } from './students-context';

export default function DashboardPage() {
  const { centers, selectedCenterId } = useCenters();
  const { classSectionsByCenter } = useClassSections();
  const { students } = useStudents();
  const selectedCenter = centers.find((center) => center.id === selectedCenterId);
  const centerStudents = students.filter((student) => student.centerId === selectedCenterId);
  const classSections = classSectionsByCenter[selectedCenterId] ?? [];
  const boysCount = classSections
    .filter((classSection) => classSection.genderGroup === 'BOYS')
    .reduce((total, classSection) => total + classSection.studentCount, 0);
  const girlsCount = classSections
    .filter((classSection) => classSection.genderGroup === 'GIRLS')
    .reduce((total, classSection) => total + classSection.studentCount, 0);
  const summaryCards = [
    { label: 'إجمالي الطلاب', value: centerStudents.length, note: 'في المركز المحدد' },
    {
      label: 'الصفوف والشُعب',
      value: classSections.length,
      note: 'في المركز المحدد',
    },
    { label: 'الذكور', value: boysCount, note: 'حسب نوع الشعبة' },
    { label: 'الإناث', value: girlsCount, note: 'حسب نوع الشعبة' },
  ];

  return (
    <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-sm font-medium text-emerald-700">الرئيسية</p>
          <h1 className="text-3xl font-bold tracking-tight">لوحة التحكم</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {selectedCenter
              ? `نظرة عامة على بيانات ${selectedCenter.name}.`
              : 'اختر مركزًا لعرض ملخص بياناته.'}
          </p>
        </div>
        <span className="w-fit rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800">
          نسخة تجريبية — البيانات توضيحية
        </span>
      </div>

      <section aria-label="ملخص المركز" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => (
          <article
            key={card.label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-slate-500">{card.label}</p>
            <p className="mt-3 text-3xl font-bold">{card.value.toLocaleString('ar')}</p>
            <p className="mt-2 text-xs text-slate-400">{card.note}</p>
          </article>
        ))}
      </section>

      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-bold">ابدأ من أقسام المركز</h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              يمكنك الانتقال إلى قسم الطلاب لاستعراض بياناتهم والبحث فيها.
            </p>
          </div>
          <Link
            href="/dashboard/students"
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-emerald-700 px-4 text-sm font-medium text-white transition hover:bg-emerald-800"
          >
            فتح قسم الطلاب
          </Link>
        </div>
      </section>
    </main>
  );
}
