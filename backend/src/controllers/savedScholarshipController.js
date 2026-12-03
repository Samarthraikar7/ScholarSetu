import mongoose from 'mongoose';
import { SavedScholarship, Scholarship } from '../models/index.js';
import HttpError from '../utils/HttpError.js';

export async function listSavedScholarships(req, res) {
  const items = await SavedScholarship.find({ user: req.user._id })
    .sort({ savedAt: -1 })
    .populate('scholarship')
    .lean();
  res.json({ items });
}

export async function saveScholarship(req, res) {
  const { scholarshipId } = req.params;
  if (!mongoose.isValidObjectId(scholarshipId)) {
    throw new HttpError(400, 'INVALID_ID', 'Scholarship ID is invalid');
  }

  const scholarship = await Scholarship.findOne({ _id: scholarshipId, isActive: true }).lean();
  if (!scholarship) throw new HttpError(404, 'NOT_FOUND', 'Scholarship not found');

  const saved = await SavedScholarship.findOneAndUpdate(
    { user: req.user._id, scholarship: scholarshipId },
    { $setOnInsert: { savedAt: new Date() } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
  );
  res.status(201).json({ saved });
}

export async function removeSavedScholarship(req, res) {
  const { scholarshipId } = req.params;
  if (!mongoose.isValidObjectId(scholarshipId)) {
    throw new HttpError(400, 'INVALID_ID', 'Scholarship ID is invalid');
  }
  await SavedScholarship.deleteOne({
    user: req.user._id,
    scholarship: scholarshipId,
  });
  res.status(204).end();
}
