'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { useCenters } from '../../centers-context';
import { useEmployees } from '../../employees-context';
import { apiRequest } from '../../../../lib/api';

type AvailableEmployee = {
  id: string;
  serialNumber: number;
  fullName: string;
  phone: string;
  email: string;
  academicQualification: string;
  academicSpecialization: string;
};

const qualificationLabels: Record<string, string> = {
  PRIMARY: 'ابتدائي',
  PREPARATORY: 'إعدادي',
  SECONDARY: 'ثانوي',
  INSTITUTE: 'معهد',
  BACHELORS: 'إجازة جامعية',
  DIPLOMA: 'دبلوم',
  MASTERS: 'ماجستير',
  DOCTORATE: 'دكتوراه',
};

export default function NewEmployeePage() {
  const router = useRouter();
  const { centers, selectedCenterId } = useCenters();
  const selectedCenter = centers.find((center) => center.id === selectedCenterId);
  const { addEmployee } = useEmployees();
  const [availableEmployees, setAvailableEmployees] = useState<AvailableEmployee[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setSelectedProfileId('');
    if (!selectedCenterId) {
      setAvailableEmployees([]);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setError('');
    void apiRequest<AvailableEmployee[]>(
      `/centers/${encodeURIComponent(selectedCenterId)}/available-employees`,
    )
      .then((profiles) => {
        if (active) setAvailableEmployees(profiles);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setAvailableEmployees([]);
          setError(
            requestError instanceof Error ? requestError.message : 'تعذر تحميل الموظفين المتاحين.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCenterId]);

  const submitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedCenterId) {
      setError('اختر مركزًا قبل إضافة الموظف.');
      return;
    }
    if (!selectedProfileId) {
      setError('اختر موظفًا من قائمة الموظفين المتاحين.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await addEmployee(selectedCenterId, selectedProfileId);
      router.push('/dashboard/employees');
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : 'تعذر إضافة الموظف إلى المركز.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const selectedProfile = availableEmployees.find((profile) => profile.id === selectedProfileId);

  return (
    <main className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-emerald-700">إدارة المركز</p>
        <h1 className="text-3xl font-bold tracking-tight">إضافة موظف إلى المركز</h1>
        <p className="mt-2 text-sm text-slate-500">
          المركز المحدد: {selectedCenter?.name ?? 'لا يوجد مركز محدد'}
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <form onSubmit={submitForm} className="grid gap-4">
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            الموظف المعتمد
            <select
              required
              value={selectedProfileId}
              disabled={loading || availableEmployees.length === 0}
              onChange={(event) => {
                setSelectedProfileId(event.target.value);
                setError('');
              }}
              className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 disabled:bg-slate-50"
            >
              <option value="">{loading ? 'جارٍ تحميل الموظفين...' : 'اختر موظفًا معتمدًا'}</option>
              {availableEmployees.map((profile) => (
                <option key={profile.id} value={profile.id}>
                  #{profile.serialNumber.toLocaleString('ar')} — {profile.fullName} —{' '}
                  {profile.academicSpecialization}
                </option>
              ))}
            </select>
          </label>

          {selectedProfile && (
            <dl className="grid gap-3 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500">الرقم التسلسلي</dt>
                <dd className="mt-1">{selectedProfile.serialNumber.toLocaleString('ar')}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">رقم الهاتف</dt>
                <dd className="mt-1">{selectedProfile.phone}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">البريد الإلكتروني</dt>
                <dd className="mt-1">{selectedProfile.email}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">التحصيل الأكاديمي</dt>
                <dd className="mt-1">
                  {qualificationLabels[selectedProfile.academicQualification] ??
                    selectedProfile.academicQualification}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">الاختصاص</dt>
                <dd className="mt-1">{selectedProfile.academicSpecialization}</dd>
              </div>
            </dl>
          )}

          {!loading && !error && availableEmployees.length === 0 && (
            <p className="rounded-lg bg-amber-50 px-3 py-3 text-sm text-amber-800">
              لا يوجد موظفون معتمدون متاحون للإضافة. يجب اعتماد طلب التوظيف أولًا من إدارة طلبات
              التوظيف.
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={!selectedCenter || loading || availableEmployees.length === 0 || submitting}
              className="min-h-11 rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:opacity-50"
            >
              {submitting ? 'جارٍ الإضافة...' : 'إضافة الموظف إلى المركز'}
            </button>
            {!selectedCenter && (
              <Link
                href="/dashboard/centers"
                className="inline-flex min-h-11 items-center text-sm font-medium text-emerald-800"
              >
                أضف مركزًا أولًا
              </Link>
            )}
            <Link
              href="/dashboard/employees"
              className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-700"
            >
              إلغاء
            </Link>
          </div>
        </form>
      </section>
    </main>
  );
}
