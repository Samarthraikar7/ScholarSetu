import mongoose from 'mongoose';
import { safeJsonOptions } from './modelOptions.js';

const adminSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: 254,
  },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['admin'], default: 'admin' },
}, { timestamps: true, ...safeJsonOptions });

export default mongoose.models.Admin || mongoose.model('Admin', adminSchema);
