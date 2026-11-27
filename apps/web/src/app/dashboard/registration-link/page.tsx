'use client';

import { useState } from 'react';
import { useCenters } from '../centers-context';

export default function RegistrationLinkPage() {
  const { centers, error: centersError, loading, selectedCenterId } = useCenters();
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const selectedCenter = centers.find((center) => center.id === selectedCenterId);
  const registrationPath = selectedCenter
    ? `/register/${encodeURIComponent(selectedCenter.slug)}`
    : '';

  const copyRegistrationLink = async () => {
    if (!registrationPath) return;

    const registrationUrl = new URL(registrationPath, window.location.origin).toString();
    try {
      await navigator.clipboard.writeText(registrationUrl);
      setNotice('تم نسخ رابط التسجيل.');
      setError('');
    } catch {
      setError(`تعذر نسخ الرابط. يمكنك نسخه يدويًا: ${registrationUrl}`);
      setNotice('');
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-emerald-700">إدارة بيانات المركز</p>
        <h1 className="text-3xl font-bold tracking-tight">رابط إضافة الطلاب الجدد</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          شارك رابط التسجيل الخاص بالمركز النشط المحدد أعلى الصفحة.
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-bold">المركز النشط</h2>
        <p className="mt-2 text-sm text-slate-600">
          {loading
            ? 'جارٍ تحميل المركز...'
            : (selectedCenter?.name ?? centersError ?? 'لا يوجد مركز نشط.')}
        </p>

        {registrationPath && (
          <>
            <p
              className="mt-4 break-all rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-700"
              dir="ltr"
            >
              {registrationPath}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={registrationPath}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center rounded-lg border border-emerald-700 px-4 text-sm font-medium text-emerald-800 transition hover:bg-emerald-50"
              >
                فتح رابط التسجيل
              </a>
              <button
                type="button"
                onClick={() => void copyRegistrationLink()}
                className="min-h-11 rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800"
              >
                نسخ الرابط
              </button>
            </div>
          </>
        )}

        {error && (
          <p
            role="alert"
            className="mt-4 break-all rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        {notice && (
          <p
            role="status"
            className="mt-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          >
            {notice}
          </p>
        )}
      </section>
    </main>
  );
}
