'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../../lib/api';

type ApplicationSummary = {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  academicQualification: string | null;
  academicSpecialization: string | null;
  createdAt: string;
};

type EmployeeApplication = ApplicationSummary & {
  firstName: string | null;
  fatherName: string | null;
  surname: string | null;
  motherName: string | null;
  gender: 'MALE' | 'FEMALE' | null;
  maritalStatus: 'SINGLE' | 'MARRIED' | null;
  childrenCount: number | null;
  wifeFullName: string | null;
  nationalNumber: string | null;
  birthPlace: string | null;
  birthDate: string | null;
  residence: string | null;
  universityName: string | null;
  quranControlMode: 'FULL_CERTIFICATE' | 'PARTIAL' | null;
  quranControlledParts: number | null;
  quranMemorizedParts: number | null;
  hasQuranIjazah: boolean | null;
  quranIjazahParts: number | null;
  currentWork: string | null;
  shariaExperience: string | null;
  photoDataUrl: string | null;
  identityDocumentDataUrl: string | null;
  academicCertificateDataUrl: string | null;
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

const valueOrDash = (value: string | number | null | undefined) => value ?? '—';

export default function EmploymentApplicationsPage() {
  const [applications, setApplications] = useState<ApplicationSummary[]>([]);
  const [selectedApplication, setSelectedApplication] = useState<EmployeeApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadApplications = useCallback(async () => {
    setLoading(true);
    try {
      const currentApplications = await apiRequest<ApplicationSummary[]>('/employee-applications');
      setApplications(currentApplications);
      setError('');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'تعذر تحميل طلبات التوظيف.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  const openApplication = async (id: string) => {
    setSelectedApplication(null);
    setDetailLoading(true);
    setError('');
    try {
      const application = await apiRequest<EmployeeApplication>(
        `/employee-applications/${encodeURIComponent(id)}`,
      );
      setSelectedApplication(application);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'تعذر تحميل تفاصيل الطلب.');
    } finally {
      setDetailLoading(false);
    }
  };

  const updateApplication = async (action: 'approve' | 'reject') => {
    if (!selectedApplication) return;
    setActionBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await apiRequest<{
        id: string;
        serialNumber?: number;
        fullName?: string;
        status?: string;
      }>(
        `/employee-applications/${encodeURIComponent(selectedApplication.id)}/${action}`,
        { method: 'POST' },
      );
      setApplications((current) =>
        current.filter((application) => application.id !== selectedApplication.id),
      );
      setSelectedApplication(null);
      setNotice(
        action === 'approve'
          ? `تم اعتماد الطلب وإضافة الموظف رقم ${result.serialNumber?.toLocaleString('ar') ?? '—'} إلى قائمة الموظفين المتاحين للمراكز.`
          : 'تم رفض طلب التوظيف.',
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : action === 'approve'
            ? 'تعذر اعتماد طلب التوظيف.'
            : 'تعذر رفض طلب التوظيف.',
      );
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-sm font-medium text-emerald-700">إدارة الموظفين</p>
          <h1 className="text-3xl font-bold tracking-tight">طلبات التوظيف</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            أنشئ رابط التقديم، ثم راجع الطلبات واعتمد المرشحين لإضافتهم إلى قائمة الموظفين.
          </p>
        </div>
        <a
          href="/employment/apply"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800"
        >
          رابط التوظيف
        </a>
      </div>

      {error && (
        <p role="alert" className="mb-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="mb-5 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {notice}
        </p>
      )}

      {selectedApplication && (
        <section className="mb-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold">{selectedApplication.fullName}</h2>
              <p className="mt-1 text-sm text-slate-500">تفاصيل طلب التوظيف</p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedApplication(null)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700"
            >
              إغلاق التفاصيل
            </button>
          </div>
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            <Detail label="الاسم الكامل" value={selectedApplication.fullName} />
            <Detail label="اسم الأم" value={valueOrDash(selectedApplication.motherName)} />
            <Detail
              label="الجنس"
              value={
                selectedApplication.gender === 'MALE'
                  ? 'ذكر'
                  : selectedApplication.gender === 'FEMALE'
                    ? 'أنثى'
                    : '—'
              }
            />
            <Detail
              label="الوضع العائلي"
              value={
                selectedApplication.maritalStatus === 'MARRIED'
                  ? 'متزوج'
                  : selectedApplication.maritalStatus === 'SINGLE'
                    ? 'عازب'
                    : '—'
              }
            />
            <Detail label="عدد الأولاد" value={valueOrDash(selectedApplication.childrenCount)} />
            {selectedApplication.wifeFullName && (
              <Detail label="اسم الزوجة الثلاثي" value={selectedApplication.wifeFullName} />
            )}
            <Detail label="الرقم الوطني" value={valueOrDash(selectedApplication.nationalNumber)} />
            <Detail label="مكان الميلاد" value={valueOrDash(selectedApplication.birthPlace)} />
            <Detail
              label="تاريخ الميلاد"
              value={
                selectedApplication.birthDate
                  ? new Date(selectedApplication.birthDate).toLocaleDateString('ar')
                  : '—'
              }
            />
            <Detail label="مكان الإقامة" value={valueOrDash(selectedApplication.residence)} />
            <Detail label="رقم الهاتف" value={selectedApplication.phone} />
            <Detail label="البريد الإلكتروني" value={valueOrDash(selectedApplication.email)} />
            <Detail
              label="التحصيل الأكاديمي"
              value={
                selectedApplication.academicQualification
                  ? (qualificationLabels[selectedApplication.academicQualification] ??
                    selectedApplication.academicQualification)
                  : '—'
              }
            />
            <Detail
              label="الاختصاص الأكاديمي"
              value={valueOrDash(selectedApplication.academicSpecialization)}
            />
            <Detail label="اسم الجامعة" value={valueOrDash(selectedApplication.universityName)} />
            <Detail
              label="شهادة ضبط القرآن"
              value={
                selectedApplication.quranControlMode === 'FULL_CERTIFICATE'
                  ? 'شهادة ضبط كامل القرآن'
                  : selectedApplication.quranControlMode === 'PARTIAL'
                    ? 'ضبط جزئي'
                    : '—'
              }
            />
            <Detail
              label="عدد الأجزاء المضبوطة"
              value={valueOrDash(selectedApplication.quranControlledParts)}
            />
            <Detail
              label="عدد الأجزاء المحفوظة"
              value={valueOrDash(selectedApplication.quranMemorizedParts)}
            />
            <Detail
              label="إجازة في القرآن"
              value={
                selectedApplication.hasQuranIjazah === null
                  ? '—'
                  : selectedApplication.hasQuranIjazah
                    ? 'نعم'
                    : 'لا'
              }
            />
            <Detail
              label="عدد الأجزاء المجاز بها"
              value={valueOrDash(selectedApplication.quranIjazahParts)}
            />
            <Detail label="العمل الحالي" value={valueOrDash(selectedApplication.currentWork)} />
            <div className="sm:col-span-2 lg:col-span-3">
              <dt className="text-xs font-medium text-slate-500">الخبرة في العلوم الشرعية</dt>
              <dd className="mt-1 whitespace-pre-wrap text-sm text-slate-800">
                {valueOrDash(selectedApplication.shariaExperience)}
              </dd>
            </div>
          </dl>

          <div className="mt-6 grid gap-5 md:grid-cols-3">
            <ApplicationImage label="الصورة الشخصية" source={selectedApplication.photoDataUrl} />
            <ApplicationImage
              label="الهوية أو إخراج القيد"
              source={selectedApplication.identityDocumentDataUrl}
            />
            <ApplicationImage
              label="الشهادة الأكاديمية"
              source={selectedApplication.academicCertificateDataUrl}
            />
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={actionBusy}
              onClick={() => void updateApplication('approve')}
              className="min-h-11 rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {actionBusy ? 'جارٍ التنفيذ...' : 'اعتماد وإضافة إلى الموظفين'}
            </button>
            <button
              type="button"
              disabled={actionBusy}
              onClick={() => void updateApplication('reject')}
              className="min-h-11 rounded-lg border border-red-300 px-5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              رفض الطلب
            </button>
          </div>
        </section>
      )}

      {detailLoading && (
        <p role="status" className="mb-5 text-sm text-slate-500">
          جارٍ تحميل تفاصيل الطلب...
        </p>
      )}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <h2 className="font-bold">الطلبات بانتظار المراجعة</h2>
        </div>
        {loading ? (
          <p className="px-5 py-12 text-center text-sm text-slate-500">جارٍ تحميل الطلبات...</p>
        ) : applications.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-slate-500">
            لا توجد طلبات توظيف بانتظار المراجعة.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-right text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-4">
                    الاسم
                  </th>
                  <th scope="col" className="px-5 py-4">
                    رقم الهاتف
                  </th>
                  <th scope="col" className="px-5 py-4">
                    التحصيل الأكاديمي
                  </th>
                  <th scope="col" className="px-5 py-4">
                    تاريخ التقديم
                  </th>
                  <th scope="col" className="px-5 py-4">
                    الإجراء
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.map((application) => (
                  <tr key={application.id}>
                    <th scope="row" className="px-5 py-4 font-medium">
                      {application.fullName}
                    </th>
                    <td className="px-5 py-4 text-slate-600">{application.phone}</td>
                    <td className="px-5 py-4 text-slate-600">
                      {application.academicQualification
                        ? (qualificationLabels[application.academicQualification] ??
                          application.academicQualification)
                        : '—'}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {new Date(application.createdAt).toLocaleDateString('ar')}
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => void openApplication(application.id)}
                        className="font-medium text-emerald-800 underline-offset-2 hover:underline"
                      >
                        مراجعة الطلب
                      </button>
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

function Detail({ label, value }: Readonly<{ label: string; value: string | number }>) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm text-slate-800">{value}</dd>
    </div>
  );
}

function ApplicationImage({ label, source }: Readonly<{ label: string; source: string | null }>) {
  return (
    <div>
      <h3 className="mb-2 text-xs font-medium text-slate-500">{label}</h3>
      {source ? (
        <a href={source} target="_blank" rel="noreferrer" className="inline-block">
          <img
            src={source}
            alt={label}
            className="max-h-64 max-w-full rounded-lg border border-slate-200 object-contain"
          />
        </a>
      ) : (
        <p className="text-sm text-slate-500">غير مرفقة</p>
      )}
    </div>
  );
}
