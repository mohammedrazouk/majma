'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { CenterSelector, CentersProvider } from './centers-context';
import { ClassSectionsProvider } from './class-sections-context';
import { EmployeesProvider } from './employees-context';
import { StudentsProvider } from './students-context';
import { apiRequest } from '../../lib/api';

type NavigationItem = {
  label: string;
  href?: string;
  disabled?: boolean;
};

const compoundNavigationItems: NavigationItem[] = [
  { label: 'إدارة المراكز', href: '/dashboard/centers' },
  { label: 'إدارة الصفوف والشعب', href: '/dashboard/classes' },
  { label: 'طلبات الطلاب الجدد', href: '/dashboard/students/new' },
  { label: 'إدارة الموظفين', href: '/dashboard/employees' },
  { label: 'طلبات التوظيف', href: '/dashboard/employment-applications' },
  { label: 'تحميل ملف إكسل الطلاب (خاص بالمجمع)', href: '/dashboard/downloads/students' },
  { label: 'تحميل ملف إكسل الموظفين (خاص بالمجمع)', href: '/dashboard/downloads/employees' },
  { label: 'إدارة الصلاحيات', disabled: true },
];

const centerNavigationItems: NavigationItem[] = [
  { label: 'إدارة متابعة الطلاب', href: '/dashboard/students' },
  { label: 'طلبات الطلاب الجدد', href: '/dashboard/students/new' },
  { label: 'معلومات الصفوف والشعب', href: '/dashboard/classes/info' },
  {
    label: 'تحميل ملف إكسل الطلاب (خاص بالمركز)',
    href: '/dashboard/downloads/students?scope=center',
  },
  {
    label: 'تحميل ملف إكسل الموظفين (خاص بالمركز)',
    href: '/dashboard/downloads/employees?scope=center',
  },
  { label: 'رابط إضافة الطلاب الجدد', href: '/dashboard/registration-link' },
];

function DashboardNavigation({
  authRole,
}: Readonly<{ authRole: 'ADMIN' | 'CENTER_SUPERVISOR' | null }>) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const navigationGroups =
    authRole === 'ADMIN'
      ? [
          { title: 'إدارة بيانات المجمع', items: compoundNavigationItems },
          { title: 'إدارة بيانات المركز', items: centerNavigationItems },
        ]
      : [{ title: 'إدارة بيانات المركز', items: centerNavigationItems }];

  return (
    <nav aria-label="أقسام الموقع" className="p-3 sm:p-4">
      <div className="flex gap-3 overflow-x-auto md:flex-col md:overflow-visible">
        {navigationGroups.map((group) => (
          <section
            key={group.title}
            aria-label={group.title}
            className="shrink-0 rounded-lg border border-slate-100 p-2 md:border-0 md:p-0"
          >
            <h2 className="px-3 py-2 text-xs font-bold text-slate-400">{group.title}</h2>
            <ul className="flex gap-1 md:flex-col">
              {group.items.map((item) => {
                if (item.disabled || !item.href) {
                  return (
                    <li key={item.label} className="shrink-0">
                      <span
                        aria-disabled="true"
                        title="سيتم العمل على هذا القسم لاحقًا"
                        className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-slate-400"
                      >
                        {item.label}
                        <span className="text-xs">لاحقًا</span>
                      </span>
                    </li>
                  );
                }

                const [hrefPath, hrefQuery = ''] = item.href.split('?');
                const itemScope = new URLSearchParams(hrefQuery).get('scope');
                const isActive = pathname === hrefPath && searchParams.get('scope') === itemScope;

                return (
                  <li key={item.label} className="shrink-0">
                    <Link
                      href={item.href}
                      aria-current={isActive ? 'page' : undefined}
                      className={`block rounded-lg px-3 py-2.5 text-sm transition ${
                        isActive
                          ? 'bg-emerald-50 font-semibold text-emerald-800'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </nav>
  );
}

export default function DashboardLayout({ children }: Readonly<{ children: ReactNode }>) {
  const router = useRouter();
  const [logoutError, setLogoutError] = useState('');
  const [authError, setAuthError] = useState('');
  const [authRole, setAuthRole] = useState<'ADMIN' | 'CENTER_SUPERVISOR' | null>(null);

  useEffect(() => {
    let active = true;
    void apiRequest<{ role: 'ADMIN' | 'CENTER_SUPERVISOR' }>('/auth/session')
      .then((session) => {
        if (active) setAuthRole(session.role);
      })
      .catch(() => {
        if (active) {
          setAuthRole(null);
          setAuthError('تعذر تحميل صلاحيات الحساب.');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    try {
      await apiRequest<{ authenticated: boolean }>('/auth/logout', { method: 'POST' });
      router.replace('/login');
    } catch (requestError) {
      setLogoutError(requestError instanceof Error ? requestError.message : 'تعذر تسجيل الخروج.');
    }
  };
  return (
    <CentersProvider>
      <ClassSectionsProvider>
        <StudentsProvider>
          <EmployeesProvider>
            <div className="min-h-screen bg-slate-50 text-slate-900 md:flex">
              <aside className="border-b border-slate-200 bg-white md:min-h-screen md:w-72 md:shrink-0 md:border-b-0 md:border-l">
                <div className="border-b border-slate-100 px-5 py-5">
                  <Link href="/dashboard" className="text-sm font-bold text-emerald-800">
                    مجمع الإمام النووي
                  </Link>
                  <p className="mt-1 text-xs text-slate-500">لوحة إدارة المركز</p>
                </div>

                <Suspense fallback={<nav aria-label="أقسام الموقع" className="p-3 sm:p-4" />}>
                  <DashboardNavigation authRole={authRole} />
                </Suspense>
              </aside>

              <div className="min-w-0 flex-1">
                <header className="flex flex-col gap-3 border-b border-slate-200 bg-white px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
                  <CenterSelector />
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    تسجيل الخروج
                  </button>
                </header>
                {logoutError && (
                  <p role="alert" className="bg-red-50 px-5 py-2 text-sm text-red-700 sm:px-8">
                    {logoutError}
                  </p>
                )}
                {authError && (
                  <p role="alert" className="bg-red-50 px-5 py-2 text-sm text-red-700 sm:px-8">
                    {authError}
                  </p>
                )}
                {children}
              </div>
            </div>
          </EmployeesProvider>
        </StudentsProvider>
      </ClassSectionsProvider>
    </CentersProvider>
  );
}
