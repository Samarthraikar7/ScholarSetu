import bcrypt from 'bcryptjs';

export async function verifyPassword(password, passwordHash) {
  if (typeof passwordHash !== 'string' || passwordHash.length === 0) return false;
  return bcrypt.compare(password, passwordHash);
}
