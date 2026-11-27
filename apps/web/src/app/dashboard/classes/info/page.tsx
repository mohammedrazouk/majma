'use client';

import Link from 'next/link';
import { useCenters } from '../../centers-context';
import { useClassSections } from '../../class-sections-context';

export default function ClassSectionsInfoPage() {
  const { centers, selectedCenterId } = useCenters();
  const { classSectionsByCenter } = useClassSections();
  const selectedCenter = centers.find((center) => center.id === selectedCenterId);
  const sections = classSectionsByCenter[selectedCenterId] ?? [];
  const classNames = [...new Set(sections.map((section) => section.className))];
  const studentCount = sections.reduce((total, section) => total + section.studentCount, 0);
  const boysCount = sections
    .filter((section) => section.genderGroup === 'BOYS')
    .reduce((total, section) => total + section.studentCount, 0);
  const girlsCount = sections
    .filter((section) => section.genderGroup === 'GIRLS')
    .reduce((total, section) => total + section.studentCount, 0);

  const summaries = classNames.map((className) => {
    const classSections = sections.filter((section) => section.className === className);
    return {
      className,
      classSerialNumber: classSections[0]?.classSerialNumber,
      sectionCount: classSections.length,
      studentCount: classSections.reduce((total, section) => total + section.studentCount, 0),
      boysCount: classSections
        .filter((section) => section.genderGroup === 'BOYS')
        .reduce((total, section) => total + section.studentCount, 0),
      girlsCount: classSections
        .filter((section) => section.genderGroup === 'GIRLS')
        .reduce((total, section) => total + section.studentCount, 0),
    };
  });

  return (
    <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-sm font-medium text-emerald-700">إدارة المركز</p>
          <h1 className="text-3xl font-bold tracking-tight">معلومات الصفوف والشعب</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {selectedCenter
              ? `ملخص الصفوف والشعب في ${selectedCenter.name}.`
              : 'اختر مركزًا لعرض معلومات صفوفه وشعبه.'}
          </p>
        </div>
        <Link
          href="/dashboard/classes"
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-700 transition hover:bg-white"
        >
          إدارة الصفوف والشعب
        </Link>
      </div>

      <section
        aria-label="ملخص الصفوف والشعب"
        className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {[
          { label: 'الصفوف', value: classNames.length },
          { label: 'الشعب', value: sections.length },
          { label: 'الطلاب', value: studentCount },
          {
            label: 'الذكور / الإناث',
            value: `${boysCount.toLocaleString('ar')} / ${girlsCount.toLocaleString('ar')}`,
          },
        ].map((item) => (
          <article
            key={item.label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-slate-500">{item.label}</p>
            <p className="mt-3 text-3xl font-bold">
              {typeof item.value === 'number' ? item.value.toLocaleString('ar') : item.value}
            </p>
          </article>
        ))}
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <h2 className="font-bold">تفاصيل الصفوف</h2>
          <p className="mt-1 text-xs text-amber-700">
            الأعداد توضيحية وتعتمد على بيانات الشعب المسجلة.
          </p>
        </div>
        {!selectedCenter ? (
          <p className="px-5 py-14 text-center text-sm text-slate-500">لا توجد مراكز متاحة.</p>
        ) : summaries.length === 0 ? (
          <p className="px-5 py-14 text-center text-sm text-slate-500">
            لا توجد صفوف مسجلة لهذا المركز.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-right text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-4">
                    الصف
                  </th>
                  <th scope="col" className="px-5 py-4">
                    الرقم التسلسلي
                  </th>
                  <th scope="col" className="px-5 py-4">
                    عدد الشعب
                  </th>
                  <th scope="col" className="px-5 py-4">
                    إجمالي الطلاب
                  </th>
                  <th scope="col" className="px-5 py-4">
                    الذكور
                  </th>
                  <th scope="col" className="px-5 py-4">
                    الإناث
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summaries.map((summary) => (
                  <tr key={summary.className}>
                    <th scope="row" className="px-5 py-4 font-medium">
                      {summary.className}
                    </th>
                    <td className="px-5 py-4 text-slate-600">
                      {summary.classSerialNumber?.toLocaleString('ar') ?? '—'}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {summary.sectionCount.toLocaleString('ar')}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {summary.studentCount.toLocaleString('ar')}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {summary.boysCount.toLocaleString('ar')}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {summary.girlsCount.toLocaleString('ar')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
