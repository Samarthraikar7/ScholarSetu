import mongoose from 'mongoose';
import eligibilityRulesSchema from './eligibilityRules.js';

const governmentSchemeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 200 },
  level: { type: String, enum: ['Central', 'State'], required: true },
  state: { type: String, trim: true, default: null },
  description: { type: String, trim: true, default: '' },
  benefits: { type: [String], default: [] },
  eligibilityCriteria: {
    text: { type: String, trim: true, default: '' },
    rules: { type: eligibilityRulesSchema, default: () => ({}) },
  },
  documents: { type: [String], default: [] },
  applicationProcedure: { type: String, trim: true, default: '' },
  officialWebsite: { type: String, trim: true, default: '' },
  isVerified: { type: Boolean, default: false },
}, { timestamps: true });

export default mongoose.models.GovernmentScheme
  || mongoose.model('GovernmentScheme', governmentSchemeSchema);
