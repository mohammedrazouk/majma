'use client';

import Link from 'next/link';
import { classSectionSchema, genderGroupSchema, type GenderGroup } from '@mjma/shared';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useCenters } from '../../centers-context';
import { useClassSections } from '../../class-sections-context';

export default function NewClassPage() {
  const router = useRouter();
  const { centers, selectedCenterId } = useCenters();
  const { classSectionsByCenter, addClassSection } = useClassSections();
  const [className, setClassName] = useState('');
  const [sectionName, setSectionName] = useState('');
  const [genderGroup, setGenderGroup] = useState<GenderGroup>('BOYS');
  const [error, setError] = useState('');
  const selectedCenter = centers.find((center) => center.id === selectedCenterId);
  const classSections = classSectionsByCenter[selectedCenterId] ?? [];

  const submitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedCenter) {
      setError('اختر مركزًا قبل إضافة الصف والشعبة.');
      return;
    }

    const result = classSectionSchema.safeParse({ className, sectionName, genderGroup });
    if (!result.success) {
      setError('أدخل اسم الصف والشعبة وحدد النوع.');
      return;
    }

    const duplicate = classSections.some(
      (item) =>
        item.className === result.data.className && item.sectionName === result.data.sectionName,
    );
    if (duplicate) {
      setError('هذا الصف والشعبة موجودان مسبقًا للمركز المحدد.');
      return;
    }

    try {
      await addClassSection(selectedCenterId, result.data);
      router.push('/dashboard/classes');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'تعذر حفظ الصف والشعبة.');
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-emerald-700">إدارة المركز</p>
        <h1 className="text-3xl font-bold tracking-tight">إضافة صف وشعبة</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          حدّد المركز النشط من القائمة أعلى الصفحة، ثم أدخل الصف والشعبة ونوع التجمع.
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <form onSubmit={submitForm} className="grid gap-5">
          <div className="rounded-lg bg-slate-50 px-4 py-3 text-sm">
            <span className="text-slate-500">المركز المحدد: </span>
            <span className="font-medium text-slate-800">
              {selectedCenter?.name ?? 'لا يوجد مركز محدد'}
            </span>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium text-slate-700">
              اسم الصف
              <input
                autoFocus
                required
                maxLength={120}
                value={className}
                onChange={(event) => setClassName(event.target.value)}
                placeholder="مثال: الصف الأول"
                className="min-h-12 rounded-lg border border-slate-300 px-3 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-slate-700">
              اسم الشعبة
              <input
                required
                maxLength={120}
                value={sectionName}
                onChange={(event) => setSectionName(event.target.value)}
                placeholder="مثال: الشعبة أ"
                className="min-h-12 rounded-lg border border-slate-300 px-3 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>
          </div>

          <label className="grid gap-2 text-sm font-medium text-slate-700">
            نوع الصف
            <select
              value={genderGroup}
              onChange={(event) => setGenderGroup(genderGroupSchema.parse(event.target.value))}
              className="min-h-12 rounded-lg border border-slate-300 bg-white px-3 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="BOYS">ذكور</option>
              <option value="GIRLS">إناث</option>
            </select>
          </label>

          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}

          <p className="rounded-lg bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-800">
            يُحفظ الصف في قاعدة البيانات ويُمنح رقمًا تسلسليًا تلقائيًا لا يمكن تغييره من النظام.
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={!selectedCenterId}
              className="min-h-11 rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              حفظ الصف والشعبة
            </button>
            <Link
              href="/dashboard/classes"
              className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              إلغاء
            </Link>
            {!selectedCenter && (
              <Link
                href="/dashboard/centers"
                className="inline-flex min-h-11 items-center text-sm font-medium text-emerald-800"
              >
                إضافة مركز أولًا
              </Link>
            )}
          </div>
        </form>
      </section>
    </main>
  );
}
