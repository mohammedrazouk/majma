'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  studentApplicationSchema,
  REGISTRATION_DOCUMENT_MAX_BYTES,
  STUDENT_PHOTO_MAX_BYTES,
  type StudentGender,
} from '@mjma/shared';
import { apiRequest } from '../../../../lib/api';
import { useCenters } from '../../centers-context';
import { useClassSections } from '../../class-sections-context';
import { useStudents } from '../../students-context';

type StudentForm = {
  firstName: string;
  fatherName: string;
  surname: string;
  motherName: string;
  birthPlace: string;
  birthDate: string;
  gender: StudentGender | '';
  residence: string;
  guardianPhone: string;
  notes: string;
  isOrphan: boolean;
  fatherIsMartyr: boolean;
  illness: string;
  fatherProfession: string;
  photoDataUrl?: string;
  registrationDocumentDataUrl?: string;
};

const emptyForm: StudentForm = {
  firstName: '',
  fatherName: '',
  surname: '',
  motherName: '',
  birthPlace: '',
  birthDate: '',
  gender: '',
  residence: '',
  guardianPhone: '',
  notes: '',
  isOrphan: false,
  fatherIsMartyr: false,
  illness: 'لا يوجد',
  fatherProfession: '',
};

const nameFields = [
  ['firstName', 'الاسم'],
  ['fatherName', 'اسم الأب'],
  ['surname', 'الكنية'],
  ['motherName', 'اسم الأم'],
] as const;

export default function AddStudentPage() {
  const router = useRouter();
  const { centers, selectedCenterId, setSelectedCenterId } = useCenters();
  const { classSectionsByCenter } = useClassSections();
  const { refreshStudents } = useStudents();
  const selectedCenter = centers.find((center) => center.id === selectedCenterId);
  const [form, setForm] = useState<StudentForm>(emptyForm);
  const [sectionId, setSectionId] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const requestedCenterId = new URLSearchParams(window.location.search).get('centerId');
    if (requestedCenterId && centers.some((center) => center.id === requestedCenterId)) {
      setSelectedCenterId(requestedCenterId);
    }
  }, [centers, setSelectedCenterId]);

  const availableSections = useMemo(() => {
    const genderGroup = form.gender === 'MALE' ? 'BOYS' : form.gender === 'FEMALE' ? 'GIRLS' : null;
    return (classSectionsByCenter[selectedCenterId] ?? []).filter(
      (section) => genderGroup !== null && section.genderGroup === genderGroup,
    );
  }, [classSectionsByCenter, form.gender, selectedCenterId]);

  const chooseImage = (
    event: ChangeEvent<HTMLInputElement>,
    field: 'photoDataUrl' | 'registrationDocumentDataUrl',
    maxBytes: number,
    imageName: string,
    sizeLabel: string,
  ) => {
    const file = event.target.files?.[0];
    setError('');
    if (!file) {
      setForm((current) => ({ ...current, [field]: undefined }));
      return;
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('ارفع صورة بصيغة JPG أو PNG أو WebP فقط.');
      setForm((current) => ({ ...current, [field]: undefined }));
      event.target.value = '';
      return;
    }
    if (file.size > maxBytes) {
      setError(`يجب ألا يتجاوز حجم ${imageName} ${sizeLabel}.`);
      setForm((current) => ({ ...current, [field]: undefined }));
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        setForm((current) => ({ ...current, [field]: result }));
      } else {
        setError(`تعذر قراءة ${imageName} المحددة.`);
      }
    };
    reader.onerror = () => setError(`تعذر قراءة ${imageName} المحددة.`);
    reader.readAsDataURL(file);
  };

  const submitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (!selectedCenterId || !sectionId) {
      setError('اختر الشعبة المناسبة للطالب.');
      return;
    }

    const parsed = studentApplicationSchema.safeParse({
      ...form,
      notes: form.notes || undefined,
    });
    if (!parsed.success) {
      setError('تحقق من الحقول المطلوبة وصحة البيانات المدخلة.');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest<{ id: string; fullName: string }>(
        `/centers/${encodeURIComponent(selectedCenterId)}/students`,
        {
          method: 'POST',
          body: JSON.stringify({ ...parsed.data, sectionId }),
        },
      );
      await refreshStudents(selectedCenterId);
      router.push('/dashboard/students');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'تعذرت إضافة الطالب.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-medium text-emerald-700">إدارة متابعة الطلاب</p>
          <h1 className="text-3xl font-bold tracking-tight">إضافة طالب</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {selectedCenter ? `إضافة طالب مباشرة إلى ${selectedCenter.name}.` : 'اختر مركزًا أولًا.'}
          </p>
        </div>
        <Link
          href="/dashboard/students"
          className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-white"
        >
          العودة إلى الطلاب
        </Link>
      </div>

      {!selectedCenter ? (
        <p className="rounded-xl border border-slate-200 bg-white px-5 py-14 text-center text-sm text-slate-500">
          اختر مركزًا من قائمة المراكز في لوحة التحكم قبل إضافة الطالب.
        </p>
      ) : (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <form onSubmit={submitForm} className="grid gap-5 sm:grid-cols-2">
            {nameFields.map(([field, label]) => (
              <label key={field} className="grid gap-2 text-sm font-medium text-slate-700">
                {label}
                <input
                  required
                  maxLength={160}
                  value={form[field]}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, [field]: event.target.value }))
                  }
                  className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
              </label>
            ))}

            <label className="grid gap-2 text-sm font-medium text-slate-700">
              مكان الميلاد
              <input
                required
                maxLength={120}
                value={form.birthPlace}
                onChange={(event) =>
                  setForm((current) => ({ ...current, birthPlace: event.target.value }))
                }
                className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-slate-700">
              تاريخ الميلاد بالتفصيل
              <input
                required
                type="date"
                value={form.birthDate}
                onChange={(event) =>
                  setForm((current) => ({ ...current, birthDate: event.target.value }))
                }
                className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-slate-700">
              الجنس
              <select
                required
                value={form.gender}
                onChange={(event) => {
                  const gender = event.target.value;
                  if (gender === '' || gender === 'MALE' || gender === 'FEMALE') {
                    setForm((current) => ({ ...current, gender }));
                    setSectionId('');
                  }
                }}
                className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              >
                <option value="">اختر الجنس</option>
                <option value="MALE">ذكر</option>
                <option value="FEMALE">أنثى</option>
              </select>
            </label>
            <label className="grid gap-2 text-sm font-medium text-slate-700">
              مكان الإقامة
              <input
                required
                maxLength={240}
                value={form.residence}
                onChange={(event) =>
                  setForm((current) => ({ ...current, residence: event.target.value }))
                }
                className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-slate-700">
              رقم الهاتف
              <input
                required
                type="tel"
                maxLength={30}
                value={form.guardianPhone}
                onChange={(event) =>
                  setForm((current) => ({ ...current, guardianPhone: event.target.value }))
                }
                className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-slate-700">
              حالة اليتم
              <select
                value={form.isOrphan ? 'true' : 'false'}
                onChange={(event) =>
                  setForm((current) => ({ ...current, isOrphan: event.target.value === 'true' }))
                }
                className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              >
                <option value="false">غير يتيم</option>
                <option value="true">يتيم</option>
              </select>
            </label>
            <label className="grid gap-2 text-sm font-medium text-slate-700">
              هل الأب شهيد؟
              <select
                value={form.fatherIsMartyr ? 'true' : 'false'}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    fatherIsMartyr: event.target.value === 'true',
                  }))
                }
                className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              >
                <option value="false">لا</option>
                <option value="true">نعم</option>
              </select>
            </label>
            <label className="grid gap-2 text-sm font-medium text-slate-700">
              هل لديه مرض؟ حدد نوع المرض
              <input
                maxLength={500}
                value={form.illness}
                onChange={(event) =>
                  setForm((current) => ({ ...current, illness: event.target.value }))
                }
                className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-slate-700">
              مهنة الأب
              <input
                maxLength={160}
                value={form.fatherProfession}
                onChange={(event) =>
                  setForm((current) => ({ ...current, fatherProfession: event.target.value }))
                }
                className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-slate-700 sm:col-span-2">
              الصف والشعبة
              <select
                required
                value={sectionId}
                onChange={(event) => setSectionId(event.target.value)}
                disabled={availableSections.length === 0}
                className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 disabled:bg-slate-50"
              >
                <option value="">
                  {availableSections.length ? 'اختر الشعبة المناسبة' : 'لا توجد شعبة مطابقة للجنس'}
                </option>
                {availableSections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.className} — {section.sectionName}
                  </option>
                ))}
              </select>
              {form.gender && availableSections.length === 0 && (
                <span className="text-xs font-normal text-amber-800">
                  أضف صفًا وشعبة من النوع المطابق لهذا المركز أولًا.
                </span>
              )}
            </label>
            <label className="grid gap-2 text-sm font-medium text-slate-700 sm:col-span-2">
              الصورة الشخصية (اختيارية، حتى 100 كيلوبايت)
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) =>
                  chooseImage(
                    event,
                    'photoDataUrl',
                    STUDENT_PHOTO_MAX_BYTES,
                    'الصورة الشخصية',
                    '100 كيلوبايت',
                  )
                }
                className="min-h-11 rounded-lg border border-slate-300 px-3 py-2 text-sm file:ml-3 file:rounded-md file:border-0 file:bg-emerald-50 file:px-3 file:py-1 file:text-emerald-800"
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-slate-700 sm:col-span-2">
              صورة إخراج القيد (إلزامية، حتى 1 ميغابايت)
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                required
                onChange={(event) =>
                  chooseImage(
                    event,
                    'registrationDocumentDataUrl',
                    REGISTRATION_DOCUMENT_MAX_BYTES,
                    'صورة إخراج القيد',
                    '1 ميغابايت',
                  )
                }
                className="min-h-11 rounded-lg border border-slate-300 px-3 py-2 text-sm file:ml-3 file:rounded-md file:border-0 file:bg-emerald-50 file:px-3 file:py-1 file:text-emerald-800"
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-slate-700 sm:col-span-2">
              ملاحظات (اختياري)
              <textarea
                rows={4}
                maxLength={1000}
                value={form.notes}
                onChange={(event) =>
                  setForm((current) => ({ ...current, notes: event.target.value }))
                }
                className="rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>

            {error && (
              <p role="alert" className="text-sm text-red-700 sm:col-span-2">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={submitting || availableSections.length === 0}
              className="min-h-12 rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2"
            >
              {submitting ? 'جارٍ إضافة الطالب...' : 'حفظ الطالب'}
            </button>
          </form>
        </section>
      )}
    </main>
  );
}
