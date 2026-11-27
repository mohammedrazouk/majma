'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useCenters } from '../centers-context';
import { useEmployees } from '../employees-context';

export default function EmployeesPage() {
  const { centers, selectedCenterId } = useCenters();
  const { employees, loading, error } = useEmployees();
  const selectedCenter = centers.find((center) => center.id === selectedCenterId);
  const [query, setQuery] = useState('');
  const visibleEmployees = useMemo(
    () =>
      employees.filter((employee) =>
        employee.fullName.toLocaleLowerCase('ar').includes(query.trim().toLocaleLowerCase('ar')),
      ),
    [employees, query],
  );

  return (
    <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-sm font-medium text-emerald-700">إدارة المركز</p>
          <h1 className="text-3xl font-bold tracking-tight">إدارة الموظفين</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {selectedCenter ? `موظفو ${selectedCenter.name}.` : 'اختر مركزًا لعرض موظفيه.'}
          </p>
        </div>
        <Link
          href="/dashboard/employees/new"
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800"
        >
          إضافة موظف
        </Link>
      </div>

      <section aria-label="ملخص الموظفين" className="mb-8 grid gap-4 sm:grid-cols-2">
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">عدد الموظفين في المركز</p>
          <p className="mt-3 text-3xl font-bold">{employees.length.toLocaleString('ar')}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">نتائج البحث</p>
          <p className="mt-3 text-3xl font-bold">{visibleEmployees.length.toLocaleString('ar')}</p>
        </article>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold">قائمة الموظفين</h2>
            <p className="mt-1 text-xs text-slate-500">الموظفون المسجلون في المركز المحدد.</p>
          </div>
          <label className="grid gap-1 text-xs font-medium text-slate-600">
            البحث بالاسم
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="min-h-10 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
          </label>
        </div>
        {error ? (
          <p role="alert" className="px-5 py-12 text-center text-sm text-red-700">
            {error}
          </p>
        ) : !selectedCenter ? (
          <p className="px-5 py-14 text-center text-sm text-slate-500">لا توجد مراكز متاحة.</p>
        ) : loading ? (
          <p role="status" className="px-5 py-14 text-center text-sm text-slate-500">
            جارٍ تحميل موظفي المركز...
          </p>
        ) : visibleEmployees.length === 0 ? (
          <p className="px-5 py-14 text-center text-sm text-slate-500">
            لا يوجد موظفون مطابقون في هذا المركز.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-right text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-4">
                    الرقم التسلسلي
                  </th>
                  <th scope="col" className="px-5 py-4">
                    الاسم
                  </th>
                  <th scope="col" className="px-5 py-4">
                    رقم الهاتف
                  </th>
                  <th scope="col" className="px-5 py-4">
                    البريد الإلكتروني
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleEmployees.map((employee) => (
                  <tr key={employee.id}>
                    <td className="px-5 py-4 text-slate-600">
                      {employee.serialNumber?.toLocaleString('ar') ?? '—'}
                    </td>
                    <th scope="row" className="px-5 py-4 font-medium">
                      {employee.fullName}
                    </th>
                    <td className="px-5 py-4 text-slate-600">{employee.phone}</td>
                    <td className="px-5 py-4 text-slate-600">{employee.email ?? '—'}</td>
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
