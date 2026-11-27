import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from './password';

describe('center supervisor passwords', () => {
  it('stores a one-way password hash and verifies only the matching password', async () => {
    const hash = await hashPassword('a-secure-center-password');

    expect(hash).not.toContain('a-secure-center-password');
    await expect(verifyPassword('a-secure-center-password', hash)).resolves.toBe(true);
    await expect(verifyPassword('a-different-password', hash)).resolves.toBe(false);
  });
});
