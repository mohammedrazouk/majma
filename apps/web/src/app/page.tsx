import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-16">
      <p className="mb-3 text-sm font-semibold text-emerald-700">منصة الإدارة والأرشفة</p>
      <h1 className="text-3xl font-bold leading-relaxed md:text-5xl">
        مجمع الإمام النووي للعلوم الشرعية والعربية
      </h1>
      <p className="mt-5 max-w-2xl leading-8 text-slate-600">
        مساحة موحدة لإدارة المراكز التعليمية وبيانات الطلاب والموظفين.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          className="inline-flex rounded-md bg-emerald-700 px-5 py-3 font-medium text-white hover:bg-emerald-800"
          href="/login"
        >
          الدخول إلى لوحة التحكم
        </Link>
      </div>
    </main>
  );
}
