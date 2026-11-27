import { NextResponse, type NextRequest } from 'next/server';

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1').replace(
  /\/$/,
  '',
);

export async function middleware(request: NextRequest) {
  try {
    const session = await fetch(`${apiBaseUrl}/auth/session`, {
      headers: { cookie: request.headers.get('cookie') ?? '' },
      cache: 'no-store',
    });
    if (session.ok) {
      const result = (await session.json()) as {
        data?: { role?: string };
      };
      if (
        result.data?.role === 'CENTER_SUPERVISOR' &&
        request.nextUrl.pathname !== '/dashboard/students/new' &&
        request.nextUrl.pathname !== '/dashboard/students' &&
        !/^\/dashboard\/students\/[^/]+\/edit$/.test(request.nextUrl.pathname)
      ) {
        return NextResponse.redirect(new URL('/dashboard/students/new', request.url));
      }
      return NextResponse.next();
    }
  } catch {
    return new NextResponse('خدمة المصادقة غير متاحة. تحقق من تشغيل الخادم ثم أعد المحاولة.', {
      status: 503,
    });
  }

  const loginUrl = new URL('/login', request.url);
  loginUrl.searchParams.set('next', request.nextUrl.pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ['/dashboard/:path*'],
};
