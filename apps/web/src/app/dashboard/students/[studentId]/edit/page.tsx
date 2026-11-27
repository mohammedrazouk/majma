'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { studentUpdateSchema, STUDENT_PHOTO_MAX_BYTES, type StudentGender } from '@mjma/shared';
import { apiRequest } from '../../../../../lib/api';
import { useCenters } from '../../../centers-context';
import { useStudents } from '../../../students-context';

type StudentEditForm = {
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
};

const emptyForm: StudentEditForm = {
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

export default function EditStudentPage() {
  const params = useParams<{ studentId: string }>();
  const studentId = params.studentId;
  const router = useRouter();
  const { centers, selectedCenterId, setSelectedCenterId } = useCenters();
  const { students, loading, error: studentsError, refreshStudents } = useStudents();
  const selectedCenter = centers.find((center) => center.id === selectedCenterId);
  const student = students.find(
    (currentStudent) =>
      currentStudent.id === studentId && currentStudent.centerId === selectedCenterId,
  );
  const [form, setForm] = useState<StudentEditForm>(emptyForm);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const requestedCenterId = new URLSearchParams(window.location.search).get('centerId');
    if (requestedCenterId && centers.some((center) => center.id === requestedCenterId)) {
      setSelectedCenterId(requestedCenterId);
    }
  }, [centers, setSelectedCenterId]);

  useEffect(() => {
    if (!student) return;
    setForm({
      firstName: student.firstName,
      fatherName: student.fatherName,
      surname: student.surname,
      motherName: student.motherName,
      birthPlace: student.birthPlace,
      birthDate: student.birthDate,
      gender: student.gender ?? '',
      residence: student.residence,
      guardianPhone: student.guardianPhone,
      notes: student.notes ?? '',
      isOrphan: student.isOrphan,
      fatherIsMartyr: student.fatherIsMartyr,
      illness: student.illness,
      fatherProfession: student.fatherProfession ?? '',
      photoDataUrl: undefined,
    });
  }, [student]);

  const choosePhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setError('');
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('ارفع صورة بصيغة JPG أو PNG أو WebP فقط.');
      event.target.value = '';
      return;
    }
    if (file.size > STUDENT_PHOTO_MAX_BYTES) {
      setError('يجب ألا يتجاوز حجم الصورة الشخصية 100 كيلوبايت.');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        setForm((current) => ({ ...current, photoDataUrl: result }));
      } else {
        setError('تعذر قراءة الصورة المحددة.');
      }
    };
    reader.onerror = () => setError('تعذر قراءة الصورة المحددة.');
    reader.readAsDataURL(file);
  };

  const submitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (!student || !selectedCenterId) {
      setError('تعذر العثور على الطالب ضمن المركز المحدد.');
      return;
    }

    const parsed = studentUpdateSchema.safeParse(form);
    if (!parsed.success) {
      setError('تحقق من الحقول المطلوبة وصحة البيانات المدخلة.');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest<{ id: string; fullName: string }>(
        `/centers/${encodeURIComponent(selectedCenterId)}/students/${encodeURIComponent(student.id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify(parsed.data),
        },
      );
      await refreshStudents(selectedCenterId);
      router.push('/dashboard/students');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'تعذر حفظ بيانات الطالب.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-medium text-emerald-700">إدارة متابعة الطلاب</p>
          <h1 className="text-3xl font-bold tracking-tight">تعديل بيانات الطالب</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {selectedCenter
              ? `تعديل بيانات الطالب في ${selectedCenter.name}.`
              : 'جارٍ تحميل المركز...'}
          </p>
        </div>
        <Link
          href="/dashboard/students"
          className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-white"
        >
          العودة إلى الطلاب
        </Link>
      </div>

      {!student ? (
        <p
          role={studentsError ? 'alert' : 'status'}
          className="rounded-xl border border-slate-200 bg-white px-5 py-14 text-center text-sm text-slate-500"
        >
          {studentsError ||
            (loading ? 'جارٍ تحميل بيانات الطالب...' : 'الطالب غير موجود في هذا المركز.')}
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
              تاريخ الميلاد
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
                  if (gender === 'MALE' || gender === 'FEMALE' || gender === '') {
                    setForm((current) => ({ ...current, gender }));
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
              هاتف ولي الأمر
              <input
                required
                dir="ltr"
                value={form.guardianPhone}
                onChange={(event) =>
                  setForm((current) => ({ ...current, guardianPhone: event.target.value }))
                }
                className="min-h-11 rounded-lg border border-slate-300 px-3 text-right outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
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
              ملاحظات
              <textarea
                rows={3}
                maxLength={1000}
                value={form.notes}
                onChange={(event) =>
                  setForm((current) => ({ ...current, notes: event.target.value }))
                }
                className="rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <label className="grid gap-2 text-sm font-medium text-slate-700 sm:col-span-2">
              صورة شخصية جديدة (اختياري، حتى 100 كيلوبايت)
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={choosePhoto}
                className="min-h-11 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              {student.photoDataUrl && !form.photoDataUrl && (
                <span className="text-xs font-normal text-slate-500">
                  ستبقى الصورة الحالية ما لم تختر صورة جديدة.
                </span>
              )}
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700 sm:col-span-2"
              >
                {error}
              </p>
            )}

            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="min-h-11 rounded-lg bg-emerald-700 px-5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? 'جارٍ الحفظ...' : 'حفظ التعديلات'}
              </button>
              <Link
                href="/dashboard/students"
                className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                إلغاء
              </Link>
            </div>
          </form>
        </section>
      )}
    </main>
  );
}
