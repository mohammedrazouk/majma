'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useCenters } from '../centers-context';

export default function CentersPage() {
  const { centers, error, loading, removeCenter } = useCenters();
  const [actionError, setActionError] = useState('');
  const [copiedCenterId, setCopiedCenterId] = useState('');

  const deleteCenter = async (id: string, name: string) => {
    if (window.confirm(`هل تريد حذف مركز "${name}" من القائمة الحالية؟`)) {
      setActionError('');
      try {
        await removeCenter(id);
      } catch (requestError) {
        setActionError(requestError instanceof Error ? requestError.message : 'تعذر حذف المركز.');
      }
    }
  };

  const copyRegistrationLink = async (slug: string, centerId: string) => {
    const registrationUrl = new URL(
      `/register/${encodeURIComponent(slug)}`,
      window.location.origin,
    ).toString();
    try {
      await navigator.clipboard.writeText(registrationUrl);
      setCopiedCenterId(centerId);
      setActionError('');
    } catch {
      setActionError(`تعذر نسخ الرابط. يمكنك فتحه مباشرة: ${registrationUrl}`);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-sm font-medium text-emerald-700">صلاحيات المشرف العام</p>
          <h1 className="text-3xl font-bold tracking-tight">إدارة المراكز</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            استعرض المراكز وأدر بياناتها من هذه الصفحة.
          </p>
        </div>
        <Link
          href="/dashboard/centers/new"
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800"
        >
          إضافة مركز
        </Link>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 p-5">
          <div>
            <h2 className="font-bold">المراكز الموجودة</h2>
            <p className="mt-1 text-sm text-slate-500">
              عدد المراكز: {centers.length.toLocaleString('ar')}
            </p>
          </div>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
            بيانات محفوظة في قاعدة البيانات
          </span>
        </div>
        {(error || actionError) && (
          <p
            role="alert"
            className="border-b border-red-100 bg-red-50 px-5 py-3 text-sm text-red-700"
          >
            {actionError || error}
          </p>
        )}
        {loading ? (
          <p className="px-5 py-14 text-center text-sm text-slate-500">جارٍ تحميل المراكز...</p>
        ) : centers.length === 0 ? (
          <p className="px-5 py-14 text-center text-sm text-slate-500">
            لا توجد مراكز في القائمة بعد. أضف مركزًا للبدء.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {centers.map((center) => (
              <li
                key={center.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="font-medium">
                  <span className="ml-2 text-sm text-slate-500">
                    #{center.serialNumber.toLocaleString('ar')}
                  </span>
                  {center.name}
                </p>
                <div className="flex gap-2">
                  <Link
                    href={`/register/${encodeURIComponent(center.slug)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg border border-emerald-200 px-3 py-2 text-sm text-emerald-800 transition hover:bg-emerald-50"
                  >
                    فتح رابط التسجيل
                  </Link>
                  <button
                    type="button"
                    onClick={() => void copyRegistrationLink(center.slug, center.id)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-50"
                  >
                    {copiedCenterId === center.id ? 'تم نسخ الرابط' : 'نسخ الرابط'}
                  </button>
                  <Link
                    href={`/dashboard/centers/${center.id}`}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-50"
                  >
                    تعديل
                  </Link>
                  <button
                    type="button"
                    onClick={() => deleteCenter(center.id, center.name)}
                    className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700 transition hover:bg-red-50"
                    aria-label={`حذف ${center.name}`}
                  >
                    حذف
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
