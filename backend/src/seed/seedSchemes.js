import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { getEnv } from '../config/env.js';
import { seedCatalog } from './catalogSeeder.js';

async function seedSchemes() {
  const env = getEnv();
  await connectDatabase(env.mongoUri);
  try {
    const result = await seedCatalog();
    console.log(
      `Catalog seeded: ${result.scholarships.inserted} scholarships and ${result.schemes.inserted} schemes inserted; existing records were left unchanged.`,
    );
  } finally {
    await disconnectDatabase();
  }
}

seedSchemes().catch((error) => {
  console.error('Scheme seed failed:', error);
  process.exitCode = 1;
});
