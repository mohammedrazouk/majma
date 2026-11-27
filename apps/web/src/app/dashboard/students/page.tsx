'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { formatStudentFullName } from '@mjma/shared';
import { apiRequest } from '../../../lib/api';
import { useClassSections } from '../class-sections-context';
import { useCenters } from '../centers-context';
import { useStudents, type Student } from '../students-context';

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

export default function StudentsPage() {
  const { students: allStudents, loading, error, refreshStudents } = useStudents();
  const { centers, selectedCenterId } = useCenters();
  const { classSectionsByCenter, refreshClassSections } = useClassSections();
  const selectedCenter = centers.find((center) => center.id === selectedCenterId);
  const [authRole, setAuthRole] = useState<'ADMIN' | 'CENTER_SUPERVISOR' | null>(null);
  const [query, setQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState('الكل');
  const [activationStudentId, setActivationStudentId] = useState('');
  const [activationSectionId, setActivationSectionId] = useState('');
  const [savingStudentId, setSavingStudentId] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionNotice, setActionNotice] = useState('');
  const classSections = classSectionsByCenter[selectedCenterId] ?? [];

  useEffect(() => {
    let active = true;
    void apiRequest<{ role: 'ADMIN' | 'CENTER_SUPERVISOR' }>('/auth/session')
      .then((session) => {
        if (active) setAuthRole(session.role);
      })
      .catch(() => {
        if (active) setAuthRole(null);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setSelectedClass('الكل');
    setActivationStudentId('');
    setActivationSectionId('');
  }, [selectedCenterId]);

  const students = useMemo(
    () => allStudents.filter((student) => student.centerId === selectedCenterId),
    [allStudents, selectedCenterId],
  );
  const classNames = useMemo(
    () => ['الكل', ...new Set(students.map((student) => student.className))],
    [students],
  );

  const filteredStudents = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('ar');

    return students.filter((student) => {
      const matchesClass = selectedClass === 'الكل' || student.className === selectedClass;
      const searchableText = [
        formatStudentFullName(student),
        student.motherName,
        student.birthPlace,
        student.residence,
        student.className,
        student.sectionName,
        student.guardianPhone,
      ]
        .join(' ')
        .toLocaleLowerCase('ar');

      return matchesClass && searchableText.includes(normalizedQuery);
    });
  }, [query, selectedClass, students]);

  const getAvailableSections = (student: Student) => {
    const genderGroup =
      student.gender === 'MALE' ? 'BOYS' : student.gender === 'FEMALE' ? 'GIRLS' : null;
    return classSections.filter(
      (section) =>
        genderGroup !== null &&
        section.genderGroup === genderGroup &&
        (section.capacity == null || section.studentCount < section.capacity),
    );
  };

  const stopStudent = async (student: Student) => {
    if (!window.confirm(`هل تريد إيقاف الطالب ${formatStudentFullName(student)}؟`)) return;
    setSavingStudentId(student.id);
    setActionError('');
    setActionNotice('');
    try {
      await apiRequest<{ id: string; isActive: boolean }>(
        `/centers/${encodeURIComponent(student.centerId)}/students/${encodeURIComponent(student.id)}/deactivate`,
        { method: 'POST' },
      );
      await Promise.all([
        refreshStudents(student.centerId),
        refreshClassSections(student.centerId),
      ]);
      setActionNotice(`تم إيقاف الطالب ${formatStudentFullName(student)}.`);
    } catch (requestError) {
      setActionError(requestError instanceof Error ? requestError.message : 'تعذر إيقاف الطالب.');
    } finally {
      setSavingStudentId('');
    }
  };

  const activateStudent = async (student: Student) => {
    if (!activationSectionId) {
      setActionError('اختر الصف والشعبة أولًا.');
      return;
    }
    setSavingStudentId(student.id);
    setActionError('');
    setActionNotice('');
    try {
      await apiRequest<{ id: string; isActive: boolean }>(
        `/centers/${encodeURIComponent(student.centerId)}/students/${encodeURIComponent(student.id)}/activate`,
        {
          method: 'POST',
          body: JSON.stringify({ sectionId: activationSectionId }),
        },
      );
      await Promise.all([
        refreshStudents(student.centerId),
        refreshClassSections(student.centerId),
      ]);
      setActivationStudentId('');
      setActivationSectionId('');
      setActionNotice(`تم تفعيل الطالب ${formatStudentFullName(student)}.`);
    } catch (requestError) {
      setActionError(requestError instanceof Error ? requestError.message : 'تعذر تفعيل الطالب.');
    } finally {
      setSavingStudentId('');
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-sm font-medium text-emerald-700">إدارة المركز</p>
          <h1 className="text-3xl font-bold tracking-tight">إدارة متابعة الطلاب</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {selectedCenter
              ? `استعرض طلاب ${selectedCenter.name} وصفوفهم وشُعبهم.`
              : 'اختر مركزًا لعرض طلابه وصفوفهم وشُعبهم.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {authRole === 'ADMIN' && (
            <Link
              href={
                selectedCenterId
                  ? `/dashboard/students/add?centerId=${encodeURIComponent(selectedCenterId)}`
                  : '/dashboard/students/add'
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center rounded-lg bg-emerald-700 px-4 text-sm font-medium text-white transition hover:bg-emerald-800"
            >
              إضافة طالب
            </Link>
          )}
          <Link
            href="/dashboard/students/new"
            className="inline-flex min-h-11 items-center rounded-lg bg-amber-600 px-4 text-sm font-medium text-white transition hover:bg-amber-700"
          >
            طلبات الطلاب الجدد
          </Link>
          {authRole === 'ADMIN' && (
            <Link
              href="/dashboard/centers"
              className="inline-flex min-h-11 items-center rounded-lg bg-emerald-700 px-4 text-sm font-medium text-white transition hover:bg-emerald-800"
            >
              روابط تسجيل المراكز
            </Link>
          )}
        </div>
      </div>

      <section aria-label="ملخص الطلاب" className="mb-8 grid gap-4 sm:grid-cols-3">
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">إجمالي الطلاب في القائمة</p>
          <p className="mt-3 text-3xl font-bold">{students.length.toLocaleString('ar')}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">الصفوف</p>
          <p className="mt-3 text-3xl font-bold">
            {new Set(students.map((student) => student.className)).size.toLocaleString('ar')}
          </p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">نتائج البحث</p>
          <p className="mt-3 text-3xl font-bold">{filteredStudents.length.toLocaleString('ar')}</p>
        </article>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold">قائمة الطلاب</h2>
            <p className="mt-1 text-sm text-slate-500">الطلاب المعتمدون في المركز المحدد.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="sr-only" htmlFor="student-search">
              البحث عن طالب
            </label>
            <input
              id="student-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="ابحث عن طالب..."
              className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 sm:w-64"
            />
            <label className="sr-only" htmlFor="class-filter">
              تصفية حسب الصف
            </label>
            <select
              id="class-filter"
              value={selectedClass}
              onChange={(event) => setSelectedClass(event.target.value)}
              className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            >
              {classNames.map((className) => (
                <option key={className} value={className}>
                  {className === 'الكل' ? 'جميع الصفوف' : className}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="border-b border-red-100 bg-red-50 px-5 py-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        {actionError && (
          <p
            role="alert"
            className="border-b border-red-100 bg-red-50 px-5 py-3 text-sm text-red-700"
          >
            {actionError}
          </p>
        )}
        {actionNotice && (
          <p
            role="status"
            className="border-b border-emerald-100 bg-emerald-50 px-5 py-3 text-sm text-emerald-800"
          >
            {actionNotice}
          </p>
        )}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-right text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
              <tr>
                <th scope="col" className="px-5 py-4">
                  إجراءات
                </th>
                <th scope="col" className="px-5 py-4">
                  الرقم التسلسلي
                </th>
                <th scope="col" className="px-5 py-4">
                  الصورة
                </th>
                <th scope="col" className="px-5 py-4">
                  الاسم الثلاثي
                </th>
                <th scope="col" className="px-5 py-4">
                  المواليد
                </th>
                <th scope="col" className="px-5 py-4">
                  الجنس
                </th>
                <th scope="col" className="px-5 py-4">
                  الصف
                </th>
                <th scope="col" className="px-5 py-4">
                  الحالة
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.map((student) => (
                <tr key={student.id} className="transition hover:bg-slate-50">
                  <td className="px-5 py-4">
                    <div className="min-w-40">
                      <details className="relative">
                        <summary className="inline-flex min-h-9 cursor-pointer list-none items-center rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
                          إجراءات
                        </summary>
                        <div className="absolute left-0 z-10 mt-1 grid min-w-36 gap-1 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                          <Link
                            href={`/dashboard/students/${encodeURIComponent(student.id)}/edit?centerId=${encodeURIComponent(student.centerId)}`}
                            className="rounded px-3 py-2 text-right text-sm hover:bg-slate-50"
                          >
                            تعديل
                          </Link>
                          {student.isActive ? (
                            <button
                              type="button"
                              disabled={savingStudentId === student.id}
                              onClick={() => void stopStudent(student)}
                              className="rounded px-3 py-2 text-right text-sm text-red-700 hover:bg-red-50 disabled:opacity-50"
                            >
                              إيقاف
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setActionError('');
                                setActionNotice('');
                                setActivationSectionId('');
                                setActivationStudentId((current) =>
                                  current === student.id ? '' : student.id,
                                );
                              }}
                              className="rounded px-3 py-2 text-right text-sm text-emerald-800 hover:bg-emerald-50"
                            >
                              تفعيل
                            </button>
                          )}
                        </div>
                      </details>
                      {activationStudentId === student.id && (
                        <div className="mt-2 grid gap-2">
                          <select
                            aria-label={`اختيار صف وشعبة للطالب ${formatStudentFullName(student)}`}
                            value={activationSectionId}
                            onChange={(event) => setActivationSectionId(event.target.value)}
                            className="min-h-10 rounded-lg border border-slate-300 bg-white px-2 text-xs"
                          >
                            <option value="">اختر الصف والشعبة</option>
                            {getAvailableSections(student).map((section) => (
                              <option key={section.id} value={section.id}>
                                {section.className} - {section.sectionName}
                              </option>
                            ))}
                          </select>
                          {getAvailableSections(student).length === 0 && (
                            <span className="text-xs text-slate-500">
                              لا توجد شعبة مطابقة متاحة حاليًا.
                            </span>
                          )}
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={!activationSectionId || savingStudentId === student.id}
                              onClick={() => void activateStudent(student)}
                              className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
                            >
                              {savingStudentId === student.id ? 'جارٍ التفعيل...' : 'تأكيد التفعيل'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActivationStudentId('');
                                setActivationSectionId('');
                              }}
                              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                            >
                              إلغاء
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-4 font-medium text-slate-700">
                    {student.serialNumber.toLocaleString('ar')}
                  </td>
                  <td className="px-5 py-4">
                    {student.photoDataUrl ? (
                      <img
                        src={student.photoDataUrl}
                        alt={`الصورة الشخصية لـ ${formatStudentFullName(student)}`}
                        className="h-12 w-12 rounded-full object-cover"
                      />
                    ) : (
                      <span
                        aria-label="لا توجد صورة شخصية"
                        className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 font-bold text-emerald-800"
                      >
                        {student.firstName.charAt(0) || '—'}
                      </span>
                    )}
                  </td>
                  <th scope="row" className="px-5 py-4 font-medium">
                    {formatStudentFullName(student)}
                  </th>
                  <td className="px-5 py-4 whitespace-nowrap text-slate-600">
                    {formatBirthDate(student.birthDate)}
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {student.gender === 'MALE' ? 'ذكر' : student.gender === 'FEMALE' ? 'أنثى' : '—'}
                  </td>
                  <td className="px-5 py-4 text-slate-600">{student.className}</td>
                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        student.isActive
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {student.isActive ? 'مفعل' : 'متوقف'}
                    </span>
                  </td>
                </tr>
              ))}
              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-14 text-center text-slate-500">
                    {loading
                      ? 'جارٍ تحميل الطلاب...'
                      : 'لا توجد نتائج مطابقة. جرّب تغيير البحث أو الصف المحدد.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">
          عرض {filteredStudents.length.toLocaleString('ar')} من{' '}
          {students.length.toLocaleString('ar')} طلاب
        </div>
      </section>
    </main>
  );
}
