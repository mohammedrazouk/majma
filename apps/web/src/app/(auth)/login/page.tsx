'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { apiRequest } from '../../../lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const session = await apiRequest<{
        authenticated: boolean;
        role: 'ADMIN' | 'CENTER_SUPERVISOR';
      }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      router.push(session.role === 'CENTER_SUPERVISOR' ? '/dashboard/students/new' : '/dashboard');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'تعذر تسجيل الدخول.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <Link href="/" className="text-sm font-bold text-emerald-800">
          مجمع الإمام النووي
        </Link>
        <p className="mt-8 text-sm font-medium text-emerald-700">مرحبًا بعودتك</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">تسجيل الدخول</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          أدخل بياناتك للانتقال إلى لوحة التحكم.
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <label className="block text-sm font-medium text-slate-700">
            اسم المستخدم
            <input
              autoComplete="username"
              autoFocus
              required
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              className="mt-2 min-h-12 w-full rounded-lg border border-slate-300 px-3 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              placeholder="أدخل اسم المستخدم"
            />
          </label>

          <label className="block text-sm font-medium text-slate-700">
            كلمة المرور
            <input
              autoComplete="current-password"
              required
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-2 min-h-12 w-full rounded-lg border border-slate-300 px-3 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              placeholder="أدخل كلمة المرور"
            />
          </label>

          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="min-h-12 w-full rounded-lg bg-emerald-700 px-4 font-medium text-white transition hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? 'جارٍ التحقق...' : 'تسجيل الدخول'}
          </button>
        </form>

        <p className="mt-5 rounded-lg bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-800">
          يتم التحقق من بيانات الدخول على الخادم ولا تُخزن كلمة المرور في المتصفح.
        </p>
      </section>
    </main>
  );
}
