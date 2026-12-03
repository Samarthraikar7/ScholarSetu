import { GovernmentScheme, Scholarship } from '../models/index.js';
import {
  governmentSchemeSeedRecords,
  scholarshipSeedRecords,
} from './catalogData.js';

async function seedUnchangedRecords(Model, records) {
  let inserted = 0;
  for (const record of records) {
    const result = await Model.updateOne(
      { name: record.name },
      { $setOnInsert: record },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
    inserted += result.upsertedCount;
  }
  return { inserted, existing: records.length - inserted };
}

export async function seedCatalog() {
  const scholarships = await seedUnchangedRecords(Scholarship, scholarshipSeedRecords);
  const schemes = await seedUnchangedRecords(GovernmentScheme, governmentSchemeSeedRecords);
  return { scholarships, schemes };
}
