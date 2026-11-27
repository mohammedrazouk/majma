import { describe, expect, it } from 'vitest';
import { canAccessCenter } from './access';

describe('center access', () => {
  it('lets a center supervisor access only their assigned center', () => {
    const supervisor = {
      role: 'CENTER_SUPERVISOR' as const,
      username: 'center-manager',
      centerId: 'center-1',
      supervisorId: 'supervisor-1',
    };

    expect(canAccessCenter(supervisor, 'center-1')).toBe(true);
    expect(canAccessCenter(supervisor, 'center-2')).toBe(false);
  });

  it('lets the global admin access any center', () => {
    expect(canAccessCenter({ role: 'ADMIN', username: 'admin' }, 'center-2')).toBe(true);
  });
});
