import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const deriveKey = promisify(scrypt);
const saltBytes = 16;
const keyBytes = 64;
const scryptOptions = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const dummyHash = '0'.repeat(saltBytes * 2) + ':' + '0'.repeat(keyBytes * 2);

export async function hashPassword(password) {
  const salt = randomBytes(saltBytes);
  const key = await deriveKey(password, salt, keyBytes, scryptOptions);
  return salt.toString('hex') + ':' + key.toString('hex');
}

export async function verifyPassword(password, passwordHash) {
  const [salt, hash] = (passwordHash ?? dummyHash).split(':');
  const expected = Buffer.from(hash, 'hex');
  const result = await deriveKey(password, Buffer.from(salt, 'hex'), keyBytes, scryptOptions);
  return expected.length === result.length && timingSafeEqual(expected, result) && Boolean(passwordHash);
}
