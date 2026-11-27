const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1').replace(
  /\/$/,
  '',
);

type ApiEnvelope<T> = {
  data: T;
  error?: {
    message?: string;
  };
};

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...init,
      headers,
      credentials: 'include',
      cache: 'no-store',
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error('تعذر الاتصال بالخادم. تحقق من تشغيل واجهة API ثم أعد المحاولة.');
    }
    throw error;
  }
  const result = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!response.ok) {
    throw new Error(result?.error?.message ?? 'تعذر الاتصال بالخادم.');
  }
  if (!result || !('data' in result)) {
    throw new Error('استجابة الخادم غير صالحة.');
  }
  return result.data;
}

export function getPublicApiBaseUrl() {
  return apiBaseUrl;
}
