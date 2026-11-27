'use client';

import { useMemo, useState } from 'react';
import type { StudentGender } from '@mjma/shared';
import { apiRequest } from '../../../../lib/api';
import { useCenters } from '../../centers-context';

type ExportStudent = {
  serialNumber: number;
  centerSerialNumber: number;
  centerName: string;
  fullName: string;
  firstName: string;
  fatherName: string;
  surname: string;
  motherName: string;
  birthDate: string;
  birthPlace: string;
  birthGovernorate: string;
  gender: StudentGender | null;
  residence: string;
  guardianPhone: string;
  notes: string;
  isOrphan: boolean;
  fatherIsMartyr: boolean;
  illness: string;
  fatherProfession: string;
  isActive: boolean;
  className: string;
  sectionName: string;
  joinedAt: string;
};

const columns: { label: string; value: (student: ExportStudent) => string | number }[] = [
  { label: 'الرقم التسلسلي للطالب', value: (student) => student.serialNumber },
  { label: 'رقم المركز التسلسلي', value: (student) => student.centerSerialNumber },
  { label: 'المركز', value: (student) => student.centerName },
  { label: 'الاسم الكامل', value: (student) => student.fullName },
  { label: 'الاسم الأول', value: (student) => student.firstName },
  { label: 'اسم الأب', value: (student) => student.fatherName },
  { label: 'الكنية', value: (student) => student.surname },
  { label: 'اسم الأم', value: (student) => student.motherName },
  { label: 'تاريخ الميلاد', value: (student) => student.birthDate },
  { label: 'مكان الولادة', value: (student) => student.birthPlace },
  { label: 'محافظة الولادة', value: (student) => student.birthGovernorate },
  {
    label: 'الجنس',
    value: (student) =>
      student.gender === 'MALE' ? 'ذكر' : student.gender === 'FEMALE' ? 'أنثى' : '',
  },
  { label: 'مكان الإقامة', value: (student) => student.residence },
  { label: 'هاتف ولي الأمر', value: (student) => student.guardianPhone },
  { label: 'ملاحظات', value: (student) => student.notes },
  { label: 'يتيم', value: (student) => (student.isOrphan ? 'نعم' : 'لا') },
  { label: 'والده شهيد', value: (student) => (student.fatherIsMartyr ? 'نعم' : 'لا') },
  { label: 'الحالة الصحية', value: (student) => student.illness },
  { label: 'مهنة الأب', value: (student) => student.fatherProfession },
  { label: 'حالة الطالب', value: (student) => (student.isActive ? 'نشط' : 'متوقف') },
  { label: 'الصف', value: (student) => student.className },
  { label: 'الشعبة', value: (student) => student.sectionName },
  { label: 'تاريخ التسجيل', value: (student) => student.joinedAt },
];

function escapeCsvValue(value: string | number) {
  let text = String(value);
  if (/^[\t\r\n ]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export default function DownloadStudentsPage({
  searchParams,
}: Readonly<{ searchParams?: { scope?: string | string[] } }>) {
  const isCenterScope = searchParams?.scope === 'center';
  const { centers, loading, error: centersError, selectedCenterId } = useCenters();
  const [selectedCenterIds, setSelectedCenterIds] = useState<string[]>([]);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const allCentersSelected = centers.length > 0 && selectedCenterIds.length === centers.length;
  const selectedCenters = useMemo(
    () =>
      isCenterScope
        ? centers.filter((center) => center.id === selectedCenterId)
        : centers.filter((center) => selectedCenterIds.includes(center.id)),
    [centers, isCenterScope, selectedCenterId, selectedCenterIds],
  );
  const selectedCenter = centers.find((center) => center.id === selectedCenterId);

  const toggleCenter = (centerId: string) => {
    setSelectedCenterIds((current) =>
      current.includes(centerId) ? current.filter((id) => id !== centerId) : [...current, centerId],
    );
    setError('');
    setNotice('');
  };

  const toggleAllCenters = () => {
    setSelectedCenterIds(allCentersSelected ? [] : centers.map((center) => center.id));
    setError('');
    setNotice('');
  };

  const downloadStudents = async () => {
    if (selectedCenters.length === 0) {
      setError(isCenterScope ? 'لا يوجد مركز نشط لتنزيل بياناته.' : 'اختر مركزًا واحدًا على الأقل.');
      return;
    }

    setDownloading(true);
    setError('');
    setNotice('');
    try {
      const query = new URLSearchParams();
      selectedCenters.forEach((center) => query.append('centerIds', center.id));
      const students = await apiRequest<ExportStudent[]>(
        `/centers/students/export?${query.toString()}`,
      );
      if (students.length === 0) {
        setNotice('لا يوجد طلاب في المراكز المحددة.');
        return;
      }

      const csvRows = [
        columns.map((column) => column.label),
        ...students.map((student) => columns.map((column) => column.value(student))),
      ];
      const csv = csvRows.map((row) => row.map(escapeCsvValue).join(',')).join('\r\n');
      const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' });
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = `students-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setNotice(`تم تنزيل بيانات ${students.length.toLocaleString('ar')} طالبًا.`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'تعذر تحميل بيانات الطلاب.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-emerald-700">
          {isCenterScope ? 'إدارة بيانات المركز' : 'إدارة بيانات المجمع'}
        </p>
        <h1 className="text-3xl font-bold tracking-tight">
          {isCenterScope
            ? 'تحميل ملف إكسل الطلاب (خاص بالمركز)'
            : 'تحميل ملف إكسل الطلاب (خاص بالمجمع)'}
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          {isCenterScope
            ? 'نزّل بيانات الطلاب في المركز النشط أعلى الصفحة بملف CSV متوافق مع Excel.'
            : 'اختر مركزًا واحدًا أو أكثر، أو حدّد جميع المراكز لتنزيل بيانات الطلاب بملف CSV متوافق مع Excel.'}
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        {isCenterScope ? (
          <div className="mb-5 rounded-lg border border-slate-200 px-4 py-3">
            <h2 className="text-sm font-bold text-slate-800">المركز النشط</h2>
            <p className="mt-1 text-sm text-slate-600">
              {loading
                ? 'جارٍ تحميل المركز...'
                : (selectedCenter?.name ?? centersError ?? 'لا يوجد مركز نشط.')}
            </p>
          </div>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-bold">المراكز</h2>
              <button
                type="button"
                onClick={toggleAllCenters}
                disabled={loading || centers.length === 0 || downloading}
                className="min-h-10 rounded-lg border border-emerald-700 px-3 text-sm font-medium text-emerald-800 transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {allCentersSelected ? 'إلغاء تحديد الكل' : 'تحديد جميع المراكز'}
              </button>
            </div>

            {loading ? (
              <p className="py-6 text-center text-sm text-slate-500">جارٍ تحميل المراكز...</p>
            ) : centers.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                {centersError || 'لا توجد مراكز متاحة.'}
              </p>
            ) : (
              <fieldset disabled={downloading} className="grid gap-2 sm:grid-cols-2">
                <legend className="sr-only">اختر المراكز المراد تنزيل بيانات طلابها</legend>
                {centers.map((center) => (
                  <label
                    key={center.id}
                    className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-slate-200 px-4 py-3 text-sm transition hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={selectedCenterIds.includes(center.id)}
                      onChange={() => toggleCenter(center.id)}
                      className="h-4 w-4 accent-emerald-700"
                    />
                    <span className="font-medium text-slate-800">{center.name}</span>
                    <span className="mr-auto text-xs text-slate-500">
                      رقم المركز {center.serialNumber.toLocaleString('ar')}
                    </span>
                  </label>
                ))}
              </fieldset>
            )}
          </>
        )}

        <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">
            {isCenterScope
              ? `المركز المحدد: ${selectedCenter?.name ?? '—'}`
              : `المراكز المحددة: ${selectedCenters.length.toLocaleString('ar')}`}
          </p>
          <button
            type="button"
            onClick={() => void downloadStudents()}
            disabled={loading || downloading || selectedCenters.length === 0}
            className="min-h-11 rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {downloading ? 'جارٍ تجهيز الملف...' : 'تحميل بيانات الطلاب'}
          </button>
        </div>

        <p className="mt-4 text-xs leading-5 text-slate-500">
          يتضمن الملف البيانات النصية للطلاب، ولا يتضمن الصور أو المستندات المرفقة.
        </p>
        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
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
