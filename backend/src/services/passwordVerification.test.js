import { describe, expect, it } from '@jest/globals';
import bcrypt from 'bcryptjs';
import { verifyPassword } from './passwordVerification.js';

describe('password verification', () => {
  it('rejects missing hashes without throwing', async () => {
    await expect(verifyPassword('candidate-password', undefined)).resolves.toBe(false);
    await expect(verifyPassword('candidate-password', null)).resolves.toBe(false);
  });

  it('compares valid password hashes', async () => {
    const hash = await bcrypt.hash('candidate-password', 4);

    await expect(verifyPassword('candidate-password', hash)).resolves.toBe(true);
    await expect(verifyPassword('different-password', hash)).resolves.toBe(false);
  });
});
