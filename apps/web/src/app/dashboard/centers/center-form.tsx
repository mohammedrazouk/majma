'use client';

import Link from 'next/link';
import { centerSchema } from '@mjma/shared';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest } from '../../../lib/api';
import { useCenters } from '../centers-context';

export default function CenterForm({ centerId }: { centerId?: string }) {
  const router = useRouter();
  const { centers, loading, addCenter, renameCenter } = useCenters();
  const center = centers.find((item) => item.id === centerId);
  const [name, setName] = useState(center?.name ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [supervisorUsername, setSupervisorUsername] = useState('');
  const [supervisorPassword, setSupervisorPassword] = useState('');
  const [hasSupervisor, setHasSupervisor] = useState(false);
  const [supervisorLoading, setSupervisorLoading] = useState(false);
  const [supervisorSaving, setSupervisorSaving] = useState(false);
  const [supervisorError, setSupervisorError] = useState('');
  const [supervisorNotice, setSupervisorNotice] = useState('');

  useEffect(() => {
    if (center) setName(center.name);
  }, [center]);

  useEffect(() => {
    if (!centerId) return;

    let active = true;
    setSupervisorLoading(true);
    void apiRequest<{ username: string } | null>(
      `/centers/${encodeURIComponent(centerId)}/supervisor`,
    )
      .then((supervisor) => {
        if (!active) return;
        setHasSupervisor(Boolean(supervisor));
        setSupervisorUsername(supervisor?.username ?? '');
      })
      .catch((requestError: unknown) => {
        if (active) {
          setSupervisorError(
            requestError instanceof Error ? requestError.message : 'تعذر تحميل حساب المشرف.',
          );
        }
      })
      .finally(() => {
        if (active) setSupervisorLoading(false);
      });

    return () => {
      active = false;
    };
  }, [centerId]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const slug = center?.slug ?? `center-${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    const result = centerSchema.safeParse({ name, slug });
    if (!result.success) {
      setError('أدخل اسم المركز بشكل صحيح، على ألا يتجاوز 120 حرفًا.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      if (centerId) {
        await renameCenter(centerId, result.data.name);
      } else {
        await addCenter({
          name: result.data.name,
          slug: result.data.slug,
        });
      }
      router.push('/dashboard/centers');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'تعذر حفظ المركز.');
    } finally {
      setSaving(false);
    }
  };

  const handleSupervisorSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!centerId) return;

    setSupervisorSaving(true);
    setSupervisorError('');
    setSupervisorNotice('');
    try {
      await apiRequest<{ username: string }>(
        `/centers/${encodeURIComponent(centerId)}/supervisor`,
        {
          method: 'PUT',
          body: JSON.stringify({
            username: supervisorUsername,
            ...(supervisorPassword ? { password: supervisorPassword } : {}),
          }),
        },
      );
      setSupervisorPassword('');
      setHasSupervisor(true);
      setSupervisorNotice('تم حفظ حساب مشرف المركز.');
    } catch (requestError) {
      setSupervisorError(
        requestError instanceof Error ? requestError.message : 'تعذر حفظ حساب المشرف.',
      );
    } finally {
      setSupervisorSaving(false);
    }
  };

  if (centerId && !center && !loading) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
        <p role="alert" className="text-sm text-red-700">
          المركز المطلوب غير موجود في القائمة الحالية.
        </p>
        <Link
          href="/dashboard/centers"
          className="mt-4 inline-flex text-sm font-medium text-emerald-800 hover:text-emerald-900"
        >
          العودة إلى إدارة المراكز
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-emerald-700">صلاحيات المشرف العام</p>
        <h1 className="text-3xl font-bold tracking-tight">
          {centerId ? 'تعديل المركز' : 'إضافة مركز'}
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          أدخل اسم المركز ثم احفظ للعودة إلى قائمة المراكز.
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <form onSubmit={handleSubmit} className="grid gap-5">
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            اسم المركز
            <input
              autoComplete="organization"
              autoFocus
              maxLength={120}
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="مثال: مركز النور التعليمي"
              className="min-h-12 rounded-lg border border-slate-300 px-3 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
          </label>

          <p className="rounded-lg bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-800">
            تُحفظ بيانات المركز في قاعدة البيانات.
          </p>

          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving || loading}
              className="min-h-11 rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? 'جارٍ الحفظ...' : centerId ? 'حفظ التعديلات' : 'حفظ المركز'}
            </button>
            <Link
              href="/dashboard/centers"
              className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              إلغاء
            </Link>
          </div>
        </form>
      </section>

      {centerId && center && (
        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5">
            <h2 className="text-xl font-bold">حساب مشرف المركز</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              يستطيع هذا الحساب مراجعة طلبات الطلاب الواردة لهذا المركز واعتمادها في صفوفه وشُعبه
              فقط.
            </p>
          </div>
          <form onSubmit={handleSupervisorSubmit} className="grid gap-5">
            <label className="grid gap-2 text-sm font-medium text-slate-700">
              اسم المستخدم
              <input
                autoComplete="username"
                required
                minLength={3}
                maxLength={120}
                value={supervisorUsername}
                onChange={(event) => setSupervisorUsername(event.target.value)}
                className="min-h-12 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-slate-700">
              {hasSupervisor ? 'كلمة مرور جديدة (اختياري)' : 'كلمة المرور'}
              <input
                autoComplete="new-password"
                type="password"
                required={!hasSupervisor}
                minLength={12}
                maxLength={200}
                value={supervisorPassword}
                onChange={(event) => setSupervisorPassword(event.target.value)}
                className="min-h-12 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
              <span className="text-xs font-normal text-slate-500">
                يجب أن تتكون كلمة المرور من 12 حرفًا على الأقل.
              </span>
            </label>
            {supervisorError && (
              <p role="alert" className="text-sm text-red-700">
                {supervisorError}
              </p>
            )}
            {supervisorNotice && (
              <p role="status" className="text-sm text-emerald-800">
                {supervisorNotice}
              </p>
            )}
            <button
              type="submit"
              disabled={supervisorSaving || supervisorLoading}
              className="min-h-11 w-fit rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {supervisorSaving
                ? 'جارٍ الحفظ...'
                : hasSupervisor
                  ? 'حفظ بيانات المشرف'
                  : 'إنشاء حساب المشرف'}
            </button>
          </form>
        </section>
      )}
    </main>
  );
}
