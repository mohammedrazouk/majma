import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSessionToken, credentialsMatch, verifySessionToken } from './session';

describe('admin sessions', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('accepts a signed, unexpired token for the configured admin', () => {
    const token = createSessionToken(
      { role: 'ADMIN', username: 'center-admin' },
      'a-session-secret-with-more-than-32-characters',
    );

    expect(verifySessionToken(token, 'a-session-secret-with-more-than-32-characters')).toEqual({
      role: 'ADMIN',
      username: 'center-admin',
      expiresAt: expect.any(Number),
    });
  });

  it('preserves the assigned center in a supervisor session', () => {
    const token = createSessionToken(
      {
        role: 'CENTER_SUPERVISOR',
        username: 'center-manager',
        centerId: 'center-1',
        supervisorId: 'supervisor-1',
      },
      'a-session-secret-with-more-than-32-characters',
    );

    expect(
      verifySessionToken(token, 'a-session-secret-with-more-than-32-characters'),
    ).toMatchObject({
      role: 'CENTER_SUPERVISOR',
      username: 'center-manager',
      centerId: 'center-1',
      supervisorId: 'supervisor-1',
    });
  });

  it('rejects altered tokens, expired tokens, and missing secrets', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-25T12:00:00.000Z'));

    const secret = 'a-session-secret-with-more-than-32-characters';
    const token = createSessionToken({ role: 'ADMIN', username: 'center-admin' }, secret);
    const [payload] = token.split('.');

    expect(verifySessionToken(`${payload}.altered`, secret)).toBeNull();
    vi.advanceTimersByTime(8 * 60 * 60 * 1000 + 1);
    expect(verifySessionToken(token, secret)).toBeNull();
    expect(verifySessionToken(token, undefined)).toBeNull();
  });

  it('compares configured credentials without exposing password values', () => {
    vi.stubEnv('ADMIN_USERNAME', 'center-admin');
    vi.stubEnv('ADMIN_PASSWORD', 'a-long-test-password');

    expect(credentialsMatch('center-admin', 'a-long-test-password')).toBe(true);
    expect(credentialsMatch('center-admin', 'incorrect-password')).toBe(false);
  });
});
