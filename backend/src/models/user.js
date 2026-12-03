import mongoose from 'mongoose';
import { safeJsonOptions } from './modelOptions.js';

const profileSchema = new mongoose.Schema({
  age: { type: Number, min: 0, max: 120, default: null },
  gender: {
    type: String,
    enum: ['female', 'male', 'other', 'prefer_not_to_say'],
    default: null,
  },
  category: { type: String, trim: true, default: null },
  annualFamilyIncome: { type: Number, min: 0, default: null },
  educationLevel: { type: String, trim: true, default: null },
  course: { type: String, trim: true, default: null },
  branch: { type: String, trim: true, default: null },
  yearOfStudy: { type: Number, min: 1, max: 20, default: null },
  collegeType: { type: String, trim: true, default: null },
  disabilityStatus: { type: Boolean, default: null },
}, { _id: false });

const userSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true, maxlength: 120 },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: 254,
  },
  passwordHash: { type: String, required: true, select: false },
  state: { type: String, trim: true, default: null },
  accountType: { type: String, enum: ['student', 'citizen'], default: 'student' },
  role: { type: String, enum: ['user'], default: 'user' },
  profile: { type: profileSchema, default: () => ({}) },
}, { timestamps: true, ...safeJsonOptions });

export default mongoose.models.User || mongoose.model('User', userSchema);
