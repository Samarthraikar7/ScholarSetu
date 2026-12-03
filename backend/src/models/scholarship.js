import mongoose from 'mongoose';
import eligibilityRulesSchema from './eligibilityRules.js';

const scholarshipSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 200 },
  provider: { type: String, trim: true, default: '' },
  level: { type: String, enum: ['Central', 'State', 'Private'], required: true },
  states: { type: [String], default: [] },
  description: { type: String, trim: true, default: '' },
  benefits: { type: [String], default: [] },
  amountText: { type: String, trim: true, default: null },
  amountVerified: { type: Boolean, default: false },
  startDate: { type: Date, default: null },
  lastDate: { type: Date, default: null },
  deadlineVerified: { type: Boolean, default: false },
  documents: { type: [String], default: [] },
  applyUrl: { type: String, trim: true, default: '' },
  officialWebsite: { type: String, trim: true, default: '' },
  sourceUrl: { type: String, trim: true, default: '' },
  isVerified: { type: Boolean, default: false },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
  verifiedAt: { type: Date, default: null },
  lastCheckedAt: { type: Date, default: null },
  isActive: { type: Boolean, default: true },
  eligibility: { type: eligibilityRulesSchema, default: () => ({}) },
}, { timestamps: true });

export default mongoose.models.Scholarship
  || mongoose.model('Scholarship', scholarshipSchema);
