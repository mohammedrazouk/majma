'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { StudentGender } from '@mjma/shared';
import { apiRequest } from '../../../../lib/api';
import { useCenters } from '../../centers-context';
import { useClassSections } from '../../class-sections-context';
import { useStudents } from '../../students-context';

type StudentApplication = {
  id: string;
  centerId: string;
  fullName: string;
  firstName: string;
  fatherName: string;
  surname: string;
  motherName: string;
  birthDate: string;
  birthPlace: string;
  gender: StudentGender | null;
  residence: string;
  guardianPhone: string;
  notes: string | null;
  isOrphan: boolean;
  fatherIsMartyr: boolean;
  illness: string;
  fatherProfession: string | null;
  requestedGrade: number | null;
  photoDataUrl: string | null;
  registrationDocumentDataUrl: string | null;
  createdAt: string;
};

const formatBirthDate = (birthDate: string) => {
  if (!birthDate) return '—';
  const date = new Date(`${birthDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('ar-SY', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
};

const requestedGradeLabels = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس'];

export default function NewStudentsPage() {
  const { centers, selectedCenterId } = useCenters();
  const selectedCenter = centers.find((center) => center.id === selectedCenterId);
  const { classSectionsByCenter } = useClassSections();
  const { refreshStudents } = useStudents();
  const [applications, setApplications] = useState<StudentApplication[]>([]);
  const [selectedSections, setSelectedSections] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submittingId, setSubmittingId] = useState('');

  const classSections = classSectionsByCenter[selectedCenterId] ?? [];

  useEffect(() => {
    let active = true;
    setApplications([]);
    setSelectedSections({});
    setError('');

    if (!selectedCenterId) {
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    void apiRequest<StudentApplication[]>(
      `/centers/${encodeURIComponent(selectedCenterId)}/student-applications`,
    )
      .then((result) => {
        if (active) setApplications(result);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error ? requestError.message : 'تعذر تحميل طلبات التسجيل.',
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

  const applicationsByGender = useMemo(
    () => ({
      MALE: classSections.filter((section) => section.genderGroup === 'BOYS'),
      FEMALE: classSections.filter((section) => section.genderGroup === 'GIRLS'),
    }),
    [classSections],
  );

  const assignStudent = async (application: StudentApplication) => {
    const sectionId = selectedSections[application.id];
    if (!selectedCenterId || !sectionId) {
      setError('اختر الشعبة المناسبة قبل اعتماد الطالب.');
      return;
    }

    setSubmittingId(application.id);
    setError('');
    setNotice('');
    try {
      const student = await apiRequest<{ id: string; serialNumber: number; fullName: string }>(
        `/centers/${encodeURIComponent(selectedCenterId)}/student-applications/${encodeURIComponent(application.id)}/assign`,
        {
          method: 'POST',
          body: JSON.stringify({ sectionId }),
        },
      );
      setApplications((current) =>
        current.filter((currentApplication) => currentApplication.id !== application.id),
      );
      setNotice(
        `تم اعتماد ${application.fullName} بالرقم التسلسلي ${student.serialNumber.toLocaleString('ar')} وإضافته إلى الشعبة المحددة.`,
      );
      await refreshStudents(selectedCenterId);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'تعذر اعتماد الطالب.');
    } finally {
      setSubmittingId('');
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-sm font-medium text-emerald-700">إدارة متابعة الطلاب</p>
          <h1 className="text-3xl font-bold tracking-tight">طلبات الطلاب الجدد</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {selectedCenter
              ? `الأسماء الواردة من رابط التسجيل إلى ${selectedCenter.name}. اختر لكل طالب صفه وشعبته لاعتماده.`
              : 'اختر مركزًا لعرض طلبات الطلاب الجدد.'}
          </p>
        </div>
        <Link
          href="/dashboard/centers"
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-700 transition hover:bg-white"
        >
          روابط تسجيل المراكز
        </Link>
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

      {!selectedCenter ? (
        <p className="rounded-xl border border-slate-200 bg-white px-5 py-14 text-center text-sm text-slate-500">
          لا توجد مراكز متاحة للاختيار.
        </p>
      ) : loading ? (
        <p className="rounded-xl border border-slate-200 bg-white px-5 py-14 text-center text-sm text-slate-500">
          جارٍ تحميل طلبات الطلاب...
        </p>
      ) : applications.length === 0 ? (
        <section className="rounded-xl border border-slate-200 bg-white px-5 py-14 text-center">
          <h2 className="font-bold">لا يوجد طلاب مرشحون</h2>
          <p className="mt-2 text-sm text-slate-500">
            ستظهر هنا الأسماء الجديدة التي تُرسل من رابط تسجيل هذا المركز.
          </p>
        </section>
      ) : (
        <section aria-label="طلبات الطلاب الجدد" className="grid gap-5">
          {applications.map((application) => {
            const genderSections =
              application.gender === null ? [] : applicationsByGender[application.gender];
            const canAssign = genderSections.length > 0;

            return (
              <article
                key={application.id}
                className="grid gap-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-[160px_1fr]"
              >
                <div className="flex items-start gap-4 md:block">
                  {application.photoDataUrl ? (
                    // The uploaded image is validated as a small PNG, JPEG, or WebP data URL.
                    <img
                      src={application.photoDataUrl}
                      alt={`الصورة الشخصية لـ ${application.fullName}`}
                      className="h-28 w-28 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-28 w-28 items-center justify-center rounded-xl bg-slate-100 text-sm text-slate-500">
                      لا توجد صورة
                    </div>
                  )}
                  <p className="mt-2 text-xs text-slate-500">
                    تاريخ التسجيل:{' '}
                    {new Intl.DateTimeFormat('ar-SY', { dateStyle: 'medium' }).format(
                      new Date(application.createdAt),
                    )}
                  </p>
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-bold">{application.fullName}</h2>
                      <p className="mt-1 text-sm text-slate-500">
                        {application.gender === 'MALE'
                          ? 'ذكر'
                          : application.gender === 'FEMALE'
                            ? 'أنثى'
                            : 'الجنس غير محدد'}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        الصف الدراسي المطلوب:{' '}
                        {application.requestedGrade === null
                          ? 'غير محدد'
                          : requestedGradeLabels[application.requestedGrade - 1]}
                      </p>
                    </div>
                    <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
                      بانتظار الفرز
                    </span>
                  </div>

                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <dt className="text-slate-500">اسم الأم</dt>
                      <dd className="mt-1 font-medium">{application.motherName}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">تاريخ الميلاد</dt>
                      <dd className="mt-1 font-medium">{formatBirthDate(application.birthDate)}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">مكان الميلاد</dt>
                      <dd className="mt-1 font-medium">{application.birthPlace}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">مكان الإقامة</dt>
                      <dd className="mt-1 font-medium">{application.residence}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">رقم الهاتف</dt>
                      <dd dir="ltr" className="mt-1 text-right font-medium">
                        {application.guardianPhone}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">حالة اليتم</dt>
                      <dd className="mt-1 font-medium">
                        {application.isOrphan ? 'يتيم' : 'غير يتيم'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">هل الأب شهيد؟</dt>
                      <dd className="mt-1 font-medium">
                        {application.fatherIsMartyr ? 'نعم' : 'لا'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">المرض</dt>
                      <dd className="mt-1 font-medium">{application.illness || 'لا يوجد'}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">مهنة الأب</dt>
                      <dd className="mt-1 font-medium">{application.fatherProfession || '—'}</dd>
                    </div>
                    <div className="sm:col-span-2 lg:col-span-3">
                      <dt className="text-slate-500">ملاحظات</dt>
                      <dd className="mt-1 whitespace-pre-wrap font-medium">
                        {application.notes || '—'}
                      </dd>
                    </div>
                    <div className="sm:col-span-2 lg:col-span-3">
                      <dt className="text-slate-500">صورة إخراج القيد</dt>
                      <dd className="mt-1 font-medium">
                        {application.registrationDocumentDataUrl ? (
                          <a
                            href={application.registrationDocumentDataUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-800 underline"
                          >
                            عرض صورة إخراج القيد
                          </a>
                        ) : (
                          'غير مرفقة'
                        )}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-end">
                    <label className="grid flex-1 gap-2 text-sm font-medium text-slate-700">
                      الصف والشعبة
                      <select
                        value={selectedSections[application.id] ?? ''}
                        onChange={(event) =>
                          setSelectedSections((current) => ({
                            ...current,
                            [application.id]: event.target.value,
                          }))
                        }
                        disabled={!canAssign}
                        className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 disabled:bg-slate-50"
                      >
                        <option value="">
                          {canAssign ? 'اختر الشعبة المناسبة' : 'لا توجد شعبة من النوع المطابق'}
                        </option>
                        {genderSections.map((section) => (
                          <option key={section.id} value={section.id}>
                            {section.className} — {section.sectionName}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      disabled={!canAssign || submittingId === application.id}
                      onClick={() => void assignStudent(application)}
                      className="min-h-11 rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {submittingId === application.id ? 'جارٍ الاعتماد...' : 'اعتماد وإضافة للطلاب'}
                    </button>
                  </div>
                  {!canAssign && (
                    <p className="mt-3 text-xs text-amber-800">
                      أنشئ شعبة من نوع {application.gender === 'MALE' ? 'الذكور' : 'الإناث'} لهذا
                      المركز أولًا.
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
