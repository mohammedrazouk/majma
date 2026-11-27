import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';

const saltLength = 16;
const keyLength = 64;

function deriveKey(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scryptCallback(password, salt, keyLength, (error, key) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(key);
    });
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(saltLength).toString('base64url');
  const derivedKey = await deriveKey(password, salt);
  return `scrypt$${salt}$${derivedKey.toString('base64url')}`;
}

export async function verifyPassword(password: string, encodedHash: string) {
  const [algorithm, salt, encodedKey, extra] = encodedHash.split('$');
  if (algorithm !== 'scrypt' || !salt || !encodedKey || extra) return false;

  const expectedKey = Buffer.from(encodedKey, 'base64url');
  if (expectedKey.length !== keyLength) return false;

  const actualKey = await deriveKey(password, salt);
  return timingSafeEqual(actualKey, expectedKey);
}
