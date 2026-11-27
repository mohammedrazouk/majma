'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  publicStudentApplicationSchema,
  REGISTRATION_DOCUMENT_MAX_BYTES,
  STUDENT_PHOTO_MAX_BYTES,
  type StudentGender,
} from '@mjma/shared';
import { apiRequest } from '../../../lib/api';

type PublicCenter = {
  id: string;
  name: string;
  slug: string;
};

type RegistrationForm = {
  firstName: string;
  fatherName: string;
  surname: string;
  motherName: string;
  birthPlace: string;
  birthDate: string;
  requestedGrade: number | null;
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

const emptyForm: RegistrationForm = {
  firstName: '',
  fatherName: '',
  surname: '',
  motherName: '',
  birthPlace: '',
  birthDate: '',
  requestedGrade: null,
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

const fieldErrorMessages: Record<string, string> = {
  firstName: 'يرجى إدخال اسم الطالب.',
  fatherName: 'يرجى إدخال اسم الأب.',
  surname: 'يرجى إدخال الكنية.',
  motherName: 'يرجى إدخال اسم الأم.',
  birthPlace: 'يرجى إدخال مكان الميلاد.',
  birthDate: 'يرجى اختيار تاريخ ميلاد صحيح.',
  requestedGrade: 'يرجى اختيار الصف الدراسي من الأول إلى السادس.',
  gender: 'يرجى اختيار الجنس.',
  residence: 'يرجى إدخال مكان الإقامة.',
  guardianPhone: 'يرجى إدخال رقم هاتف صحيح.',
  illness: 'يرجى كتابة نوع المرض أو إبقاء «لا يوجد».',
  registrationDocumentDataUrl: 'يرجى إرفاق صورة إخراج القيد بصيغة مدعومة.',
};

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <span id={id} role="alert" className="text-xs font-normal text-red-700">
      {message}
    </span>
  );
}

export default function PublicStudentRegistrationPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const [center, setCenter] = useState<PublicCenter | null>(null);
  const [loadingCenter, setLoadingCenter] = useState(true);
  const [form, setForm] = useState<RegistrationForm>(emptyForm);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const updateFormField = <K extends keyof RegistrationForm>(
    field: K,
    value: RegistrationForm[K],
  ) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      if (!(field in current)) return current;
      const updated = { ...current };
      delete updated[field];
      return updated;
    });
    setError('');
  };

  useEffect(() => {
    let active = true;
    setLoadingCenter(true);
    void apiRequest<PublicCenter>(`/public/centers/${encodeURIComponent(slug)}`)
      .then((result) => {
        if (active) setCenter(result);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error ? requestError.message : 'تعذر التحقق من رابط التسجيل.',
          );
        }
      })
      .finally(() => {
        if (active) setLoadingCenter(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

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
      updateFormField(field, undefined);
      return;
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      const message = 'ارفع صورة بصيغة JPG أو PNG أو WebP فقط.';
      updateFormField(field, undefined);
      setError(message);
      setFieldErrors((current) => ({ ...current, [field]: message }));
      event.target.value = '';
      return;
    }
    if (file.size > maxBytes) {
      const message = `يجب ألا يتجاوز حجم ${imageName} ${sizeLabel}.`;
      updateFormField(field, undefined);
      setError(message);
      setFieldErrors((current) => ({ ...current, [field]: message }));
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        updateFormField(field, result);
      } else {
        const message = `تعذر قراءة ${imageName} المحددة.`;
        setError(message);
        setFieldErrors((current) => ({ ...current, [field]: message }));
      }
    };
    reader.onerror = () => {
      const message = `تعذر قراءة ${imageName} المحددة.`;
      setError(message);
      setFieldErrors((current) => ({ ...current, [field]: message }));
    };
    reader.readAsDataURL(file);
  };

  const submitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSuccess(false);
    const result = publicStudentApplicationSchema.safeParse(form);
    if (!result.success) {
      const nextFieldErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const field = String(issue.path[0] ?? 'form');
        nextFieldErrors[field] ??= fieldErrorMessages[field] ?? 'يرجى تصحيح قيمة هذا الحقل.';
      }
      setFieldErrors(nextFieldErrors);
      setError('يرجى مراجعة الحقول المحددة وتصحيحها قبل الإرسال.');
      const firstInvalidField = Object.keys(nextFieldErrors)[0];
      if (firstInvalidField) document.getElementById(firstInvalidField)?.focus();
      return;
    }
    setFieldErrors({});

    setSubmitting(true);
    try {
      await apiRequest<{ id: string; centerName: string; status: string }>(
        `/public/centers/${encodeURIComponent(slug)}/student-applications`,
        {
          method: 'POST',
          body: JSON.stringify(result.data),
        },
      );
      setForm(emptyForm);
      setFieldErrors({});
      setFormKey((current) => current + 1);
      setSuccess(true);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'تعذر إرسال طلب التسجيل.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingCenter) {
    return (
      <main className="flex min-h-screen items-center justify-center px-5 text-sm text-slate-500">
        جارٍ تحميل استمارة التسجيل...
      </main>
    );
  }

  if (!center) {
    return (
      <main className="mx-auto max-w-xl px-5 py-20 text-center">
        <h1 className="text-2xl font-bold">تعذر تحميل استمارة التسجيل</h1>
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
        <Link href="/" className="mt-6 inline-flex text-sm font-medium text-emerald-800">
          العودة إلى الصفحة الرئيسية
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-5 py-8 sm:px-8 sm:py-12">
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-emerald-700">استمارة تسجيل طالب جديد</p>
        <h1 className="text-3xl font-bold tracking-tight">{center.name}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          أدخل بيانات الطالب بدقة. سيراجع المركز الطلب قبل إضافته إلى صف وشعبة.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <form key={formKey} noValidate onSubmit={submitForm} className="grid gap-5 sm:grid-cols-2">
          <p className="text-sm text-slate-600 sm:col-span-2">
            <span className="text-red-600" aria-hidden="true">
              *
            </span>{' '}
            الحقول المشار إليها مطلوبة.
          </p>
          {nameFields.map(([field, label]) => (
            <label key={field} className="grid gap-2 text-sm font-medium text-slate-700">
              <span>
                {label}{' '}
                <span className="text-red-600" aria-hidden="true">
                  *
                </span>
              </span>
              <input
                id={field}
                autoComplete={field === 'firstName' ? 'given-name' : 'off'}
                autoFocus={field === 'firstName'}
                required
                maxLength={160}
                value={form[field]}
                aria-invalid={Boolean(fieldErrors[field])}
                aria-describedby={fieldErrors[field] ? `${field}-error` : undefined}
                onChange={(event) => updateFormField(field, event.target.value)}
                className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
              <FieldError id={`${field}-error`} message={fieldErrors[field]} />
            </label>
          ))}

          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <span>
              مكان الميلاد{' '}
              <span className="text-red-600" aria-hidden="true">
                *
              </span>
            </span>
            <input
              id="birthPlace"
              required
              maxLength={120}
              value={form.birthPlace}
              aria-invalid={Boolean(fieldErrors.birthPlace)}
              aria-describedby={fieldErrors.birthPlace ? 'birthPlace-error' : undefined}
              onChange={(event) => updateFormField('birthPlace', event.target.value)}
              className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
            <FieldError id="birthPlace-error" message={fieldErrors.birthPlace} />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <span>
              تاريخ الميلاد بالتفصيل{' '}
              <span className="text-red-600" aria-hidden="true">
                *
              </span>
            </span>
            <input
              id="birthDate"
              required
              type="date"
              value={form.birthDate}
              aria-invalid={Boolean(fieldErrors.birthDate)}
              aria-describedby={fieldErrors.birthDate ? 'birthDate-error' : undefined}
              onChange={(event) => updateFormField('birthDate', event.target.value)}
              className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
            <FieldError id="birthDate-error" message={fieldErrors.birthDate} />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <span>
              الصف الدراسي{' '}
              <span className="text-red-600" aria-hidden="true">
                *
              </span>
            </span>
            <select
              id="requestedGrade"
              required
              value={form.requestedGrade ?? ''}
              aria-invalid={Boolean(fieldErrors.requestedGrade)}
              aria-describedby={fieldErrors.requestedGrade ? 'requestedGrade-error' : undefined}
              onChange={(event) =>
                updateFormField('requestedGrade', Number(event.target.value) || null)
              }
              className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="">اختر الصف الدراسي</option>
              <option value="1">الأول</option>
              <option value="2">الثاني</option>
              <option value="3">الثالث</option>
              <option value="4">الرابع</option>
              <option value="5">الخامس</option>
              <option value="6">السادس</option>
            </select>
            <FieldError id="requestedGrade-error" message={fieldErrors.requestedGrade} />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <span>
              الجنس{' '}
              <span className="text-red-600" aria-hidden="true">
                *
              </span>
            </span>
            <select
              id="gender"
              required
              value={form.gender}
              aria-invalid={Boolean(fieldErrors.gender)}
              aria-describedby={fieldErrors.gender ? 'gender-error' : undefined}
              onChange={(event) => {
                const gender = event.target.value;
                if (gender === '' || gender === 'MALE' || gender === 'FEMALE') {
                  updateFormField('gender', gender);
                }
              }}
              className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="">اختر الجنس</option>
              <option value="MALE">ذكر</option>
              <option value="FEMALE">أنثى</option>
            </select>
            <FieldError id="gender-error" message={fieldErrors.gender} />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <span>
              مكان الإقامة{' '}
              <span className="text-red-600" aria-hidden="true">
                *
              </span>
            </span>
            <input
              id="residence"
              required
              maxLength={240}
              value={form.residence}
              aria-invalid={Boolean(fieldErrors.residence)}
              aria-describedby={fieldErrors.residence ? 'residence-error' : undefined}
              onChange={(event) => updateFormField('residence', event.target.value)}
              className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
            <FieldError id="residence-error" message={fieldErrors.residence} />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <span>
              رقم الهاتف{' '}
              <span className="text-red-600" aria-hidden="true">
                *
              </span>
            </span>
            <input
              id="guardianPhone"
              required
              type="tel"
              maxLength={30}
              value={form.guardianPhone}
              aria-invalid={Boolean(fieldErrors.guardianPhone)}
              aria-describedby={fieldErrors.guardianPhone ? 'guardianPhone-error' : undefined}
              onChange={(event) => updateFormField('guardianPhone', event.target.value)}
              className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
            <FieldError id="guardianPhone-error" message={fieldErrors.guardianPhone} />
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
            <span>
              هل لديه مرض؟ حدد نوع المرض{' '}
              <span className="text-red-600" aria-hidden="true">
                *
              </span>
            </span>
            <input
              id="illness"
              required
              maxLength={500}
              value={form.illness}
              aria-invalid={Boolean(fieldErrors.illness)}
              aria-describedby={fieldErrors.illness ? 'illness-error' : undefined}
              onChange={(event) => updateFormField('illness', event.target.value)}
              className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
            <FieldError id="illness-error" message={fieldErrors.illness} />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            مهنة الأب
            <input
              maxLength={160}
              value={form.fatherProfession}
              onChange={(event) => updateFormField('fatherProfession', event.target.value)}
              className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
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
              aria-invalid={Boolean(fieldErrors.photoDataUrl)}
              aria-describedby={fieldErrors.photoDataUrl ? 'photoDataUrl-error' : undefined}
              className="min-h-11 rounded-lg border border-slate-300 px-3 py-2 text-sm file:ml-3 file:rounded-md file:border-0 file:bg-emerald-50 file:px-3 file:py-1 file:text-emerald-800"
            />
            <FieldError id="photoDataUrl-error" message={fieldErrors.photoDataUrl} />
          </label>
          {form.photoDataUrl && (
            <img
              src={form.photoDataUrl}
              alt="معاينة الصورة الشخصية"
              className="h-28 w-28 rounded-xl object-cover sm:col-span-2"
            />
          )}
          <label className="grid gap-2 text-sm font-medium text-slate-700 sm:col-span-2">
            <span>
              صورة إخراج القيد (إلزامية، حتى 1 ميغابايت){' '}
              <span className="text-red-600" aria-hidden="true">
                *
              </span>
            </span>
            <input
              id="registrationDocumentDataUrl"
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
              aria-invalid={Boolean(fieldErrors.registrationDocumentDataUrl)}
              aria-describedby={
                fieldErrors.registrationDocumentDataUrl
                  ? 'registrationDocumentDataUrl-error'
                  : undefined
              }
              className="min-h-11 rounded-lg border border-slate-300 px-3 py-2 text-sm file:ml-3 file:rounded-md file:border-0 file:bg-emerald-50 file:px-3 file:py-1 file:text-emerald-800"
            />
            <FieldError
              id="registrationDocumentDataUrl-error"
              message={fieldErrors.registrationDocumentDataUrl}
            />
          </label>
          {form.registrationDocumentDataUrl && (
            <img
              src={form.registrationDocumentDataUrl}
              alt="معاينة صورة إخراج القيد"
              className="max-h-80 max-w-full rounded-xl object-contain sm:col-span-2"
            />
          )}
          <label className="grid gap-2 text-sm font-medium text-slate-700 sm:col-span-2">
            ملاحظات (اختياري)
            <textarea
              rows={4}
              maxLength={1000}
              value={form.notes}
              onChange={(event) => updateFormField('notes', event.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
          </label>

          {error && (
            <p role="alert" className="text-sm text-red-700 sm:col-span-2">
              {error}
            </p>
          )}
          {success && (
            <p
              role="status"
              className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 sm:col-span-2"
            >
              وصل طلب التسجيل إلى المركز بنجاح، وسيتم مراجعته قبل تثبيت الصف والشعبة.
            </p>
          )}
          <p className="rounded-lg bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-600 sm:col-span-2">
            تُرسل البيانات إلى المركز المحدد فقط، ولا يُعتمد الطالب قبل مراجعته من الإدارة.
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-12 rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2"
          >
            {submitting ? 'جارٍ إرسال الطلب...' : 'إرسال طلب التسجيل'}
          </button>
        </form>
      </section>
    </main>
  );
}
