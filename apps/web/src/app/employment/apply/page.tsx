'use client';

import Link from 'next/link';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  REGISTRATION_DOCUMENT_MAX_BYTES,
  STUDENT_PHOTO_MAX_BYTES,
  publicEmployeeApplicationSchema,
  type MaritalStatus,
  type QuranControlMode,
  type StudentGender,
} from '@mjma/shared';
import { apiRequest } from '../../../lib/api';

type EmployeeApplicationForm = {
  firstName: string;
  fatherName: string;
  surname: string;
  motherName: string;
  gender: StudentGender | '';
  birthPlace: string;
  birthDate: string;
  residence: string;
  phone: string;
  email: string;
  maritalStatus: MaritalStatus | '';
  childrenCount: number;
  wifeFullName: string;
  nationalNumber: string;
  academicQualification: string;
  academicSpecialization: string;
  universityName: string;
  quranControlMode: QuranControlMode;
  quranControlledParts: number;
  quranMemorizedParts: number;
  hasQuranIjazah: boolean;
  quranIjazahParts: number;
  currentWork: string;
  shariaExperience: string;
  photoDataUrl?: string;
  identityDocumentDataUrl?: string;
  academicCertificateDataUrl?: string;
};

const emptyForm: EmployeeApplicationForm = {
  firstName: '',
  fatherName: '',
  surname: '',
  motherName: '',
  gender: '',
  birthPlace: '',
  birthDate: '',
  residence: '',
  phone: '',
  email: '',
  maritalStatus: '',
  childrenCount: 0,
  wifeFullName: '',
  nationalNumber: '',
  academicQualification: '',
  academicSpecialization: '',
  universityName: '',
  quranControlMode: 'PARTIAL',
  quranControlledParts: 0,
  quranMemorizedParts: 0,
  hasQuranIjazah: false,
  quranIjazahParts: 0,
  currentWork: '',
  shariaExperience: '',
};

const qualificationOptions = [
  ['PRIMARY', 'ابتدائي'],
  ['PREPARATORY', 'إعدادي'],
  ['SECONDARY', 'ثانوي'],
  ['INSTITUTE', 'معهد'],
  ['BACHELORS', 'إجازة جامعية'],
  ['DIPLOMA', 'دبلوم'],
  ['MASTERS', 'ماجستير'],
  ['DOCTORATE', 'دكتوراه'],
] as const;

const nameFields = [
  ['firstName', 'الاسم'],
  ['fatherName', 'اسم الأب'],
  ['surname', 'الكنية'],
  ['motherName', 'اسم الأم'],
] as const;

type ImageField = 'photoDataUrl' | 'identityDocumentDataUrl' | 'academicCertificateDataUrl';

export default function EmploymentApplicationPage() {
  const [form, setForm] = useState<EmployeeApplicationForm>(emptyForm);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const updateFormField = <K extends keyof EmployeeApplicationForm>(
    field: K,
    value: EmployeeApplicationForm[K],
  ) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    setError('');
    setSuccess(false);
  };

  const chooseImage = (
    event: ChangeEvent<HTMLInputElement>,
    field: ImageField,
    maxBytes: number,
    label: string,
    sizeLabel: string,
  ) => {
    const file = event.target.files?.[0];
    setError('');
    setSuccess(false);
    if (!file) {
      updateFormField(field, undefined);
      return;
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      updateFormField(field, undefined);
      setFieldErrors((current) => ({
        ...current,
        [field]: `ارفع ${label} بصيغة JPG أو PNG أو WebP فقط.`,
      }));
      event.target.value = '';
      return;
    }
    if (file.size > maxBytes) {
      updateFormField(field, undefined);
      setFieldErrors((current) => ({
        ...current,
        [field]: `يجب ألا يتجاوز حجم ${label} ${sizeLabel}.`,
      }));
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateFormField(field, reader.result);
      } else {
        setFieldErrors((current) => ({
          ...current,
          [field]: `تعذرت قراءة ${label} المحددة.`,
        }));
      }
    };
    reader.onerror = () =>
      setFieldErrors((current) => ({
        ...current,
        [field]: `تعذرت قراءة ${label} المحددة.`,
      }));
    reader.readAsDataURL(file);
  };

  const submitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSuccess(false);

    const parsed = publicEmployeeApplicationSchema.safeParse(form);
    if (!parsed.success) {
      const messages: Record<string, string> = {};
      const fieldMessages: Record<string, string> = {
        firstName: 'أدخل الاسم.',
        fatherName: 'أدخل اسم الأب.',
        surname: 'أدخل الكنية.',
        motherName: 'أدخل اسم الأم.',
        gender: 'اختر الجنس.',
        birthPlace: 'أدخل مكان الميلاد.',
        birthDate: 'أدخل تاريخ ميلاد صحيحًا.',
        residence: 'أدخل مكان الإقامة.',
        phone: 'أدخل رقم هاتف صحيحًا (7 خانات على الأقل).',
        email: 'أدخل بريدًا إلكترونيًا صحيحًا.',
        maritalStatus: 'اختر الوضع العائلي.',
        childrenCount: 'أدخل عددًا صحيحًا غير سالب.',
        wifeFullName: 'أدخل الاسم الثلاثي للزوجة.',
        nationalNumber: 'أدخل الرقم الوطني (حتى 32 خانة أو حرفًا).',
        academicQualification: 'اختر التحصيل الأكاديمي.',
        academicSpecialization: 'أدخل الاختصاص الأكاديمي.',
        universityName: 'أدخل اسم الجامعة.',
        quranControlledParts: 'أدخل عدد الأجزاء المضبوطة بين 0 و30.',
        quranMemorizedParts: 'أدخل عدد الأجزاء المحفوظة بين 0 و30.',
        quranIjazahParts: 'أدخل عدد الأجزاء المجاز بها بين 1 و30.',
        currentWork: 'أدخل العمل الحالي.',
        shariaExperience: 'أدخل خبرتك في مجال العلوم الشرعية.',
        photoDataUrl: 'ارفع صورة شخصية صالحة لا يتجاوز حجمها 100 كيلوبايت.',
        identityDocumentDataUrl: 'ارفع صورة الهوية أو إخراج القيد بصيغة صحيحة.',
        academicCertificateDataUrl: 'ارفع صورة الشهادة الأكاديمية بصيغة صحيحة.',
      };
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (typeof field === 'string' && !messages[field]) {
          messages[field] =
            issue.code === 'custom' && issue.message !== 'Invalid input'
              ? issue.message
              : (fieldMessages[field] ?? 'تحقق من صحة هذه القيمة.');
        }
      }
      setFieldErrors(messages);
      setError('تحقق من الحقول المطلوبة وصحة البيانات المدخلة، ثم أعد الإرسال.');
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      await apiRequest<{ id: string; status: string }>('/public/employee-applications', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      setForm(emptyForm);
      setFormKey((current) => current + 1);
      setSuccess(true);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'تعذر إرسال طلب التوظيف.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-12">
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-emerald-700">طلبات التوظيف</p>
        <h1 className="text-3xl font-bold tracking-tight">طلب توظيف</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          املأ البيانات التالية بدقة. سيراجع المشرف الطلب قبل إضافتك إلى سجل الموظفين.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <form key={formKey} noValidate onSubmit={submitForm} className="grid gap-5 sm:grid-cols-2">
          {nameFields.map(([field, label]) => (
            <label key={field} className="grid gap-2 text-sm font-medium text-slate-700">
              <RequiredLabel>{label}</RequiredLabel>
              <input
                required
                maxLength={160}
                value={form[field]}
                onChange={(event) => updateFormField(field, event.target.value)}
                className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
              <FieldError message={fieldErrors[field]} />
            </label>
          ))}

          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <RequiredLabel>الجنس</RequiredLabel>
            <select
              required
              value={form.gender}
              onChange={(event) => {
                if (event.target.value === 'MALE' || event.target.value === 'FEMALE') {
                  updateFormField('gender', event.target.value);
                  if (event.target.value === 'FEMALE') updateFormField('wifeFullName', '');
                }
              }}
              className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="">اختر الجنس</option>
              <option value="MALE">ذكر</option>
              <option value="FEMALE">أنثى</option>
            </select>
            <FieldError message={fieldErrors.gender} />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <RequiredLabel>الوضع العائلي</RequiredLabel>
            <select
              required
              value={form.maritalStatus}
              onChange={(event) => {
                if (event.target.value === 'SINGLE' || event.target.value === 'MARRIED') {
                  updateFormField('maritalStatus', event.target.value);
                  if (event.target.value === 'SINGLE' || form.gender !== 'MALE') {
                    updateFormField('wifeFullName', '');
                  }
                }
              }}
              className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="">اختر الوضع العائلي</option>
              <option value="SINGLE">{form.gender === 'FEMALE' ? 'عازبة' : 'عازب'}</option>
              <option value="MARRIED">{form.gender === 'FEMALE' ? 'متزوجة' : 'متزوج'}</option>
            </select>
            <FieldError message={fieldErrors.maritalStatus} />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <RequiredLabel>عدد الأولاد</RequiredLabel>
            <input
              required
              type="number"
              min={0}
              step={1}
              value={form.childrenCount}
              onChange={(event) => updateFormField('childrenCount', Number(event.target.value))}
              className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
            <FieldError message={fieldErrors.childrenCount} />
          </label>
          {form.gender === 'MALE' && form.maritalStatus === 'MARRIED' && (
            <label className="grid gap-2 text-sm font-medium text-slate-700 sm:col-span-2">
              <RequiredLabel>اسم الزوجة الثلاثي</RequiredLabel>
              <input
                required
                maxLength={160}
                value={form.wifeFullName}
                onChange={(event) => updateFormField('wifeFullName', event.target.value)}
                placeholder="الاسم الأول واسم الأب والكنية"
                className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
              <FieldError message={fieldErrors.wifeFullName} />
            </label>
          )}
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <RequiredLabel>الرقم الوطني</RequiredLabel>
            <input
              required
              type="text"
              inputMode="numeric"
              maxLength={32}
              value={form.nationalNumber}
              onChange={(event) => updateFormField('nationalNumber', event.target.value)}
              className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
            <FieldError message={fieldErrors.nationalNumber} />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <RequiredLabel>مكان الميلاد</RequiredLabel>
            <input
              required
              maxLength={120}
              value={form.birthPlace}
              onChange={(event) => updateFormField('birthPlace', event.target.value)}
              className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
            <FieldError message={fieldErrors.birthPlace} />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <RequiredLabel>تاريخ الميلاد</RequiredLabel>
            <input
              required
              type="date"
              value={form.birthDate}
              onChange={(event) => updateFormField('birthDate', event.target.value)}
              className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
            <FieldError message={fieldErrors.birthDate} />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <RequiredLabel>مكان الإقامة</RequiredLabel>
            <input
              required
              maxLength={240}
              value={form.residence}
              onChange={(event) => updateFormField('residence', event.target.value)}
              className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
            <FieldError message={fieldErrors.residence} />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <RequiredLabel>رقم الهاتف</RequiredLabel>
            <input
              required
              type="tel"
              maxLength={30}
              value={form.phone}
              onChange={(event) => updateFormField('phone', event.target.value)}
              className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
            <FieldError message={fieldErrors.phone} />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <RequiredLabel>البريد الإلكتروني</RequiredLabel>
            <input
              required
              type="email"
              maxLength={254}
              value={form.email}
              onChange={(event) => updateFormField('email', event.target.value)}
              className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
            <FieldError message={fieldErrors.email} />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <RequiredLabel>التحصيل الأكاديمي</RequiredLabel>
            <select
              required
              value={form.academicQualification}
              onChange={(event) => updateFormField('academicQualification', event.target.value)}
              className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="">اختر التحصيل الأكاديمي</option>
              {qualificationOptions.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <FieldError message={fieldErrors.academicQualification} />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <RequiredLabel>الاختصاص الأكاديمي</RequiredLabel>
            <input
              required
              maxLength={160}
              value={form.academicSpecialization}
              onChange={(event) => updateFormField('academicSpecialization', event.target.value)}
              className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
            <FieldError message={fieldErrors.academicSpecialization} />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <RequiredLabel>اسم الجامعة</RequiredLabel>
            <input
              required
              maxLength={180}
              value={form.universityName}
              onChange={(event) => updateFormField('universityName', event.target.value)}
              className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
            <FieldError message={fieldErrors.universityName} />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <RequiredLabel>شهادة الضبط بالقرآن</RequiredLabel>
            <select
              value={form.quranControlMode}
              onChange={(event) => {
                if (event.target.value === 'FULL_CERTIFICATE' || event.target.value === 'PARTIAL') {
                  const quranControlMode = event.target.value;
                  setForm((current) => ({
                    ...current,
                    quranControlMode,
                    quranControlledParts:
                      quranControlMode === 'FULL_CERTIFICATE' ? 30 : current.quranControlledParts,
                  }));
                  setFieldErrors((current) => {
                    const next = { ...current };
                    delete next.quranControlMode;
                    delete next.quranControlledParts;
                    return next;
                  });
                  setError('');
                  setSuccess(false);
                }
              }}
              className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="FULL_CERTIFICATE">شهادة ضبط كامل القرآن</option>
              <option value="PARTIAL">أضبط عددًا من الأجزاء</option>
            </select>
          </label>
          {form.quranControlMode === 'FULL_CERTIFICATE' ? (
            <p className="self-end rounded-lg bg-emerald-50 px-3 py-3 text-sm text-emerald-800">
              عدد الأجزاء المضبوطة: ٣٠ جزءًا
            </p>
          ) : (
            <label className="grid gap-2 text-sm font-medium text-slate-700">
              <RequiredLabel>عدد الأجزاء التي تضبطها</RequiredLabel>
              <input
                required
                type="number"
                min={0}
                max={30}
                value={form.quranControlledParts}
                onChange={(event) =>
                  updateFormField('quranControlledParts', Number(event.target.value))
                }
                className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
              <FieldError message={fieldErrors.quranControlledParts} />
            </label>
          )}
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <RequiredLabel>كم جزءًا تحفظ من القرآن الكريم؟</RequiredLabel>
            <input
              required
              type="number"
              min={0}
              max={30}
              value={form.quranMemorizedParts}
              onChange={(event) =>
                updateFormField('quranMemorizedParts', Number(event.target.value))
              }
              className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
            <FieldError message={fieldErrors.quranMemorizedParts} />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <RequiredLabel>هل لديك إجازة في القرآن الكريم؟</RequiredLabel>
            <select
              value={form.hasQuranIjazah ? 'true' : 'false'}
              onChange={(event) => {
                const hasQuranIjazah = event.target.value === 'true';
                setForm((current) => ({
                  ...current,
                  hasQuranIjazah,
                  quranIjazahParts: hasQuranIjazah ? Math.max(current.quranIjazahParts, 1) : 0,
                }));
                setFieldErrors((current) => {
                  const next = { ...current };
                  delete next.hasQuranIjazah;
                  delete next.quranIjazahParts;
                  return next;
                });
                setError('');
                setSuccess(false);
              }}
              className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="false">لا</option>
              <option value="true">نعم</option>
            </select>
            <FieldError message={fieldErrors.hasQuranIjazah} />
          </label>
          {form.hasQuranIjazah && (
            <label className="grid gap-2 text-sm font-medium text-slate-700">
              <RequiredLabel>عدد الأجزاء التي لديك إجازة بها</RequiredLabel>
              <input
                required
                type="number"
                min={1}
                max={30}
                value={form.quranIjazahParts}
                onChange={(event) =>
                  updateFormField('quranIjazahParts', Number(event.target.value))
                }
                className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
              <FieldError message={fieldErrors.quranIjazahParts} />
            </label>
          )}
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <RequiredLabel>العمل الحالي</RequiredLabel>
            <input
              required
              maxLength={200}
              value={form.currentWork}
              onChange={(event) => updateFormField('currentWork', event.target.value)}
              className="min-h-11 rounded-lg border border-slate-300 px-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
            <FieldError message={fieldErrors.currentWork} />
          </label>
          <label className="grid gap-2 text-sm font-medium text-slate-700 sm:col-span-2">
            <RequiredLabel>الخبرة في مجال العلوم الشرعية</RequiredLabel>
            <textarea
              required
              rows={4}
              maxLength={3000}
              value={form.shariaExperience}
              onChange={(event) => updateFormField('shariaExperience', event.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
            <FieldError message={fieldErrors.shariaExperience} />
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
            <FieldError message={fieldErrors.photoDataUrl} />
          </label>
          {form.photoDataUrl && (
            <img
              src={form.photoDataUrl}
              alt="معاينة الصورة الشخصية"
              className="h-28 w-28 rounded-xl object-cover sm:col-span-2"
            />
          )}
          <label className="grid gap-2 text-sm font-medium text-slate-700 sm:col-span-2">
            <RequiredLabel>صورة الهوية أو إخراج القيد (إلزامية، حتى 1 ميغابايت)</RequiredLabel>
            <input
              required
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) =>
                chooseImage(
                  event,
                  'identityDocumentDataUrl',
                  REGISTRATION_DOCUMENT_MAX_BYTES,
                  'صورة الهوية أو إخراج القيد',
                  '1 ميغابايت',
                )
              }
              className="min-h-11 rounded-lg border border-slate-300 px-3 py-2 text-sm file:ml-3 file:rounded-md file:border-0 file:bg-emerald-50 file:px-3 file:py-1 file:text-emerald-800"
            />
            <FieldError message={fieldErrors.identityDocumentDataUrl} />
          </label>
          {form.identityDocumentDataUrl && (
            <img
              src={form.identityDocumentDataUrl}
              alt="معاينة صورة الهوية أو إخراج القيد"
              className="max-h-80 max-w-full rounded-xl object-contain sm:col-span-2"
            />
          )}
          <label className="grid gap-2 text-sm font-medium text-slate-700 sm:col-span-2">
            <RequiredLabel>صورة الشهادة الأكاديمية (إلزامية، حتى 1 ميغابايت)</RequiredLabel>
            <input
              required
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) =>
                chooseImage(
                  event,
                  'academicCertificateDataUrl',
                  REGISTRATION_DOCUMENT_MAX_BYTES,
                  'صورة الشهادة الأكاديمية',
                  '1 ميغابايت',
                )
              }
              className="min-h-11 rounded-lg border border-slate-300 px-3 py-2 text-sm file:ml-3 file:rounded-md file:border-0 file:bg-emerald-50 file:px-3 file:py-1 file:text-emerald-800"
            />
            <FieldError message={fieldErrors.academicCertificateDataUrl} />
          </label>
          {form.academicCertificateDataUrl && (
            <img
              src={form.academicCertificateDataUrl}
              alt="معاينة صورة الشهادة الأكاديمية"
              className="max-h-80 max-w-full rounded-xl object-contain sm:col-span-2"
            />
          )}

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
              تم إرسال طلبك بنجاح، وسيتم التواصل معك بعد مراجعته.
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="min-h-12 rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2"
          >
            {submitting ? 'جارٍ إرسال الطلب...' : 'إرسال طلب التوظيف'}
          </button>
        </form>
        <Link href="/" className="mt-5 inline-flex text-sm font-medium text-emerald-800">
          العودة إلى الصفحة الرئيسية
        </Link>
      </section>
    </main>
  );
}

function RequiredLabel({ children }: Readonly<{ children: string }>) {
  return (
    <span>
      {children}{' '}
      <span className="text-red-600" aria-hidden="true">
        *
      </span>
    </span>
  );
}

function FieldError({ message }: Readonly<{ message?: string }>) {
  return message ? <span className="text-xs font-normal text-red-700">{message}</span> : null;
}
