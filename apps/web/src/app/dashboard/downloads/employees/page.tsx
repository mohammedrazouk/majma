'use client';

import { useMemo, useState } from 'react';
import { apiRequest } from '../../../../lib/api';
import { useCenters } from '../../centers-context';

type ExportEmployee = {
  serialNumber: number | null;
  centerSerialNumber: number;
  centerName: string;
  departmentName: string;
  fullName: string;
  firstName: string;
  fatherName: string;
  surname: string;
  motherName: string;
  gender: 'MALE' | 'FEMALE' | null;
  birthPlace: string;
  birthDate: string;
  residence: string;
  phone: string;
  email: string;
  academicQualification: string | null;
  academicSpecialization: string;
  universityName: string;
  quranControlMode: 'FULL_CERTIFICATE' | 'PARTIAL' | null;
  quranControlledParts: number | null;
  quranMemorizedParts: number | null;
  hasQuranIjazah: boolean | null;
  quranIjazahParts: number | null;
  currentWork: string;
  shariaExperience: string;
  maritalStatus: 'SINGLE' | 'MARRIED' | null;
  childrenCount: number | null;
  wifeFullName: string;
  nationalNumber: string;
  isActive: boolean;
  joinedAt: string;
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

const columns: { label: string; value: (employee: ExportEmployee) => string | number }[] = [
  { label: 'الرقم التسلسلي للموظف', value: (employee) => employee.serialNumber ?? '' },
  { label: 'رقم المركز التسلسلي', value: (employee) => employee.centerSerialNumber },
  { label: 'المركز', value: (employee) => employee.centerName },
  { label: 'القسم', value: (employee) => employee.departmentName },
  { label: 'الاسم الكامل', value: (employee) => employee.fullName },
  { label: 'الاسم الأول', value: (employee) => employee.firstName },
  { label: 'اسم الأب', value: (employee) => employee.fatherName },
  { label: 'الكنية', value: (employee) => employee.surname },
  { label: 'اسم الأم', value: (employee) => employee.motherName },
  {
    label: 'الجنس',
    value: (employee) =>
      employee.gender === 'MALE' ? 'ذكر' : employee.gender === 'FEMALE' ? 'أنثى' : '',
  },
  { label: 'مكان الميلاد', value: (employee) => employee.birthPlace },
  { label: 'تاريخ الميلاد', value: (employee) => employee.birthDate },
  { label: 'مكان الإقامة', value: (employee) => employee.residence },
  { label: 'رقم الهاتف', value: (employee) => employee.phone },
  { label: 'البريد الإلكتروني', value: (employee) => employee.email },
  {
    label: 'التحصيل الأكاديمي',
    value: (employee) =>
      employee.academicQualification
        ? (qualificationLabels[employee.academicQualification] ?? employee.academicQualification)
        : '',
  },
  { label: 'الاختصاص الأكاديمي', value: (employee) => employee.academicSpecialization },
  { label: 'اسم الجامعة', value: (employee) => employee.universityName },
  {
    label: 'ضبط القرآن',
    value: (employee) =>
      employee.quranControlMode === 'FULL_CERTIFICATE'
        ? 'شهادة ضبط كامل القرآن'
        : employee.quranControlMode === 'PARTIAL'
          ? 'ضبط جزئي'
          : '',
  },
  { label: 'الأجزاء المضبوطة', value: (employee) => employee.quranControlledParts ?? '' },
  { label: 'الأجزاء المحفوظة', value: (employee) => employee.quranMemorizedParts ?? '' },
  {
    label: 'لديه إجازة قرآنية',
    value: (employee) =>
      employee.hasQuranIjazah === null ? '' : employee.hasQuranIjazah ? 'نعم' : 'لا',
  },
  { label: 'أجزاء الإجازة', value: (employee) => employee.quranIjazahParts ?? '' },
  { label: 'العمل الحالي', value: (employee) => employee.currentWork },
  { label: 'الخبرة الشرعية', value: (employee) => employee.shariaExperience },
  {
    label: 'الوضع العائلي',
    value: (employee) =>
      employee.maritalStatus === 'MARRIED'
        ? 'متزوج'
        : employee.maritalStatus === 'SINGLE'
          ? 'عازب'
          : '',
  },
  { label: 'عدد الأولاد', value: (employee) => employee.childrenCount ?? '' },
  { label: 'اسم الزوجة الثلاثي', value: (employee) => employee.wifeFullName },
  { label: 'الرقم الوطني', value: (employee) => employee.nationalNumber },
  { label: 'حالة الموظف', value: (employee) => (employee.isActive ? 'نشط' : 'متوقف') },
  { label: 'تاريخ الإضافة إلى المركز', value: (employee) => employee.joinedAt },
];

function escapeCsvValue(value: string | number) {
  let text = String(value);
  if (/^[\t\r\n ]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export default function DownloadEmployeesPage({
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

  const downloadEmployees = async () => {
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
      const employees = await apiRequest<ExportEmployee[]>(
        `/centers/employees/export?${query.toString()}`,
      );
      if (employees.length === 0) {
        setNotice('لا يوجد موظفون مسجلون في المراكز المحددة.');
        return;
      }

      const csvRows = [
        columns.map((column) => column.label),
        ...employees.map((employee) => columns.map((column) => column.value(employee))),
      ];
      const csv = csvRows.map((row) => row.map(escapeCsvValue).join(',')).join('\r\n');
      const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' });
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = `employees-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setNotice(`تم تنزيل بيانات ${employees.length.toLocaleString('ar')} موظفًا.`);
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : 'تعذر تحميل بيانات الموظفين.',
      );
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
            ? 'تحميل ملف إكسل الموظفين (خاص بالمركز)'
            : 'تحميل ملف إكسل الموظفين (خاص بالمجمع)'}
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          {isCenterScope
            ? 'نزّل بيانات الموظفين في المركز النشط أعلى الصفحة بملف CSV متوافق مع Excel.'
            : 'اختر مركزًا واحدًا أو أكثر، أو حدّد جميع المراكز لتنزيل بيانات الموظفين بملف CSV متوافق مع Excel.'}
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
                <legend className="sr-only">اختر المراكز المراد تنزيل بيانات موظفيها</legend>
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
            onClick={() => void downloadEmployees()}
            disabled={loading || downloading || selectedCenters.length === 0}
            className="min-h-11 rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {downloading ? 'جارٍ تجهيز الملف...' : 'تحميل بيانات الموظفين'}
          </button>
        </div>

        <p className="mt-4 text-xs leading-5 text-slate-500">
          يتضمن الملف بيانات الموظفين النصية، ولا يتضمن الصور أو المستندات المرفقة.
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
