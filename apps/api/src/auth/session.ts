import { createHmac, timingSafeEqual } from 'node:crypto';

export const ADMIN_SESSION_COOKIE = 'mjma_admin_session';
const sessionDurationMs = 8 * 60 * 60 * 1000;

export type SessionIdentity =
  | { role: 'ADMIN'; username: string }
  | { role: 'CENTER_SUPERVISOR'; username: string; centerId: string; supervisorId: string };

export type SessionPayload = SessionIdentity & { expiresAt: number };

function safeEqual(left: string, right: string) {
  const leftDigest = createHmac('sha256', 'comparison').update(left).digest();
  const rightDigest = createHmac('sha256', 'comparison').update(right).digest();
  return timingSafeEqual(leftDigest, rightDigest);
}

export function credentialsMatch(username: string, password: string) {
  const expectedUsername = process.env.ADMIN_USERNAME;
  const expectedPassword = process.env.ADMIN_PASSWORD;
  return Boolean(
    expectedUsername &&
    expectedPassword &&
    safeEqual(username, expectedUsername) &&
    safeEqual(password, expectedPassword),
  );
}

export function createSessionToken(identity: SessionIdentity, secret: string) {
  const payload: SessionPayload = {
    ...identity,
    expiresAt: Date.now() + sessionDurationMs,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = createHmac('sha256', secret).update(encodedPayload).digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function isSessionPayload(value: unknown): value is SessionPayload {
  if (typeof value !== 'object' || value === null) return false;
  const payload = value as Record<string, unknown>;

  if (typeof payload.username !== 'string' || typeof payload.expiresAt !== 'number') return false;
  if (payload.role === 'ADMIN') return true;
  return (
    payload.role === 'CENTER_SUPERVISOR' &&
    typeof payload.centerId === 'string' &&
    typeof payload.supervisorId === 'string'
  );
}

export function verifySessionToken(token: string | undefined, secret: string | undefined) {
  if (!token || !secret) return null;

  const [encodedPayload, signature, extra] = token.split('.');
  if (!encodedPayload || !signature || extra) return null;

  const expectedSignature = createHmac('sha256', secret).update(encodedPayload).digest('base64url');
  if (!safeEqual(signature, expectedSignature)) return null;

  try {
    const payload: unknown = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    return isSessionPayload(payload) && payload.expiresAt > Date.now() ? payload : null;
  } catch {
    return null;
  }
}

export function getCookieValue(cookieHeader: string | undefined, name: string) {
  const cookie = cookieHeader
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return cookie?.slice(name.length + 1);
}
