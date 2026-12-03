import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { getEnv } from '../config/env.js';
import { Admin } from '../models/index.js';
import { seedCatalog } from './catalogSeeder.js';

async function seed() {
  const env = getEnv();
  const name = process.env.ADMIN_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || !password || password.length < 12 || /^replace/i.test(password)) {
    throw new Error('Set ADMIN_NAME, a valid ADMIN_EMAIL, and a unique ADMIN_PASSWORD of at least 12 characters in .env');
  }

  await connectDatabase(env.mongoUri);
  try {
    const catalogResult = await seedCatalog();
    const passwordHash = await bcrypt.hash(password, 12);
    await Admin.findOneAndUpdate(
      { email },
      { $set: { name, email, passwordHash, role: 'admin' } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    );
    console.log(
      `Seed complete: admin account configured; inserted ${catalogResult.scholarships.inserted} scholarships and ${catalogResult.schemes.inserted} schemes.`,
    );
  } finally {
    await disconnectDatabase();
  }
}

seed().catch((error) => {
  console.error('Database seed failed:', error);
  process.exitCode = 1;
});
