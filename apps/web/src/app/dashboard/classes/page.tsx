'use client';

import Link from 'next/link';
import { useCenters } from '../centers-context';
import { useClassSections } from '../class-sections-context';

export default function ClassesPage() {
  const { centers, selectedCenterId } = useCenters();
  const { classSectionsByCenter } = useClassSections();
  const selectedCenter = centers.find((center) => center.id === selectedCenterId);
  const classSections = classSectionsByCenter[selectedCenterId] ?? [];
  const boysCount = classSections
    .filter((classSection) => classSection.genderGroup === 'BOYS')
    .reduce((total, classSection) => total + classSection.studentCount, 0);
  const girlsCount = classSections
    .filter((classSection) => classSection.genderGroup === 'GIRLS')
    .reduce((total, classSection) => total + classSection.studentCount, 0);

  return (
    <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-sm font-medium text-emerald-700">إدارة المركز</p>
          <h1 className="text-3xl font-bold tracking-tight">إدارة الصفوف والشعب</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {selectedCenter
              ? `الصفوف والشُعب التابعة لـ ${selectedCenter.name}.`
              : 'أضف مركزًا أولًا لعرض الصفوف والشُعب التابعة له.'}
          </p>
        </div>
        {selectedCenter ? (
          <Link
            href="/dashboard/classes/new"
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800"
          >
            إضافة صف
          </Link>
        ) : (
          <button
            type="button"
            disabled
            className="min-h-11 rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white opacity-50"
          >
            إضافة صف
          </button>
        )}
      </div>

      <section aria-label="إحصائيات الطلاب حسب النوع" className="mb-8 grid gap-4 sm:grid-cols-2">
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">إجمالي الذكور في المركز</p>
          <p className="mt-3 text-3xl font-bold">{boysCount.toLocaleString('ar')}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">إجمالي الإناث في المركز</p>
          <p className="mt-3 text-3xl font-bold">{girlsCount.toLocaleString('ar')}</p>
        </article>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <h2 className="font-bold">الصفوف الحالية</h2>
          <p className="mt-1 text-xs text-amber-700">
            بيانات توضيحية — تتضمن الصف والشعبة والنوع وعدد الطلاب.
          </p>
        </div>
        {!selectedCenter ? (
          <p className="px-5 py-14 text-center text-sm text-slate-500">
            لا توجد مراكز متاحة للاختيار.
          </p>
        ) : classSections.length === 0 ? (
          <p className="px-5 py-14 text-center text-sm text-slate-500">
            لا توجد صفوف لهذا المركز بعد. استخدم «إضافة صف» لإنشاء أول صف.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-right text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-4">
                    الصف
                  </th>
                  <th scope="col" className="px-5 py-4">
                    الرقم التسلسلي
                  </th>
                  <th scope="col" className="px-5 py-4">
                    الشعبة
                  </th>
                  <th scope="col" className="px-5 py-4">
                    عدد الطلاب
                  </th>
                  <th scope="col" className="px-5 py-4">
                    النوع
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classSections.map((classSection) => (
                  <tr key={classSection.id}>
                    <th scope="row" className="px-5 py-4 font-medium">
                      {classSection.className}
                    </th>
                    <td className="px-5 py-4 text-slate-600">
                      {classSection.classSerialNumber.toLocaleString('ar')}
                    </td>
                    <td className="px-5 py-4 text-slate-600">{classSection.sectionName}</td>
                    <td className="px-5 py-4 text-slate-600">
                      {classSection.studentCount.toLocaleString('ar')}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          classSection.genderGroup === 'BOYS'
                            ? 'bg-sky-50 text-sky-700'
                            : 'bg-fuchsia-50 text-fuchsia-700'
                        }`}
                      >
                        {classSection.genderGroup === 'BOYS' ? 'ذكور' : 'إناث'}
                      </span>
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
