import mongoose from 'mongoose';

const eligibilityRulesSchema = new mongoose.Schema({
  allowedCategories: { type: [String], default: [] },
  maxIncome: { type: Number, min: 0, default: null },
  minIncome: { type: Number, min: 0, default: null },
  allowedStates: { type: [String], default: [] },
  educationLevels: { type: [String], default: [] },
  allowedCourses: { type: [String], default: [] },
  minYear: { type: Number, min: 1, default: null },
  maxYear: { type: Number, min: 1, default: null },
  minAge: { type: Number, min: 0, default: null },
  maxAge: { type: Number, min: 0, default: null },
  allowedGenders: { type: [String], default: [] },
  requiresDisability: { type: Boolean, default: null },
  collegeTypes: { type: [String], default: [] },
  extraConditionsText: { type: String, trim: true, default: '' },
}, { _id: false });

export default eligibilityRulesSchema;
