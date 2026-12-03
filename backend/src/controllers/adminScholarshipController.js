import mongoose from 'mongoose';
import { SavedScholarship, Scholarship } from '../models/index.js';
import {
  escapeRegex,
  getPagination,
  paginationResult,
} from '../utils/listQuery.js';
import HttpError from '../utils/HttpError.js';

const editableFields = [
  'name',
  'provider',
  'level',
  'states',
  'description',
  'benefits',
  'amountText',
  'startDate',
  'documents',
  'applyUrl',
  'officialWebsite',
  'sourceUrl',
  'isActive',
  'eligibility',
];

const contentFields = editableFields.filter((field) => field !== 'isActive');

function pickFields(source, fields) {
  return Object.fromEntries(fields
    .filter((field) => Object.prototype.hasOwnProperty.call(source, field))
    .map((field) => [field, source[field]]));
}

function requireObjectId(id, resourceName) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new HttpError(400, 'INVALID_ID', `${resourceName} ID is invalid`);
  }
}

function listFilter(query) {
  const filter = {};
  if (query.isActive !== undefined) filter.isActive = query.isActive;
  if (query.isVerified !== undefined) filter.isVerified = query.isVerified;
  if (query.q) {
    const search = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ name: search }, { provider: search }];
  }
  return filter;
}

export async function listAdminScholarships(req, res) {
  const { page, limit, skip } = getPagination(req.query);
  const filter = listFilter(req.query);
  const [total, items] = await Promise.all([
    Scholarship.countDocuments(filter),
    Scholarship.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(limit).lean(),
  ]);
  res.json({ items, pagination: paginationResult(page, limit, total) });
}

export async function getAdminScholarship(req, res) {
  requireObjectId(req.params.id, 'Scholarship');
  const scholarship = await Scholarship.findById(req.params.id).lean();
  if (!scholarship) throw new HttpError(404, 'NOT_FOUND', 'Scholarship not found');
  res.json({ scholarship });
}

export async function createScholarship(req, res) {
  const input = pickFields(req.body, editableFields);
  const scholarship = await Scholarship.create({
    ...input,
    isVerified: false,
    verifiedBy: null,
    verifiedAt: null,
    lastCheckedAt: null,
    amountVerified: false,
    lastDate: null,
    deadlineVerified: false,
  });
  res.status(201).json({ scholarship });
}

export async function updateScholarship(req, res) {
  requireObjectId(req.params.id, 'Scholarship');
  const update = pickFields(req.body, editableFields);
  if (Object.keys(update).length === 0) {
    throw new HttpError(422, 'VALIDATION_ERROR', 'Provide at least one editable scholarship field');
  }

  if (Object.prototype.hasOwnProperty.call(update, 'amountText')) {
    update.amountVerified = false;
  }
  if (contentFields.some((field) => Object.prototype.hasOwnProperty.call(update, field))) {
    update.isVerified = false;
    update.verifiedBy = null;
    update.verifiedAt = null;
    update.lastCheckedAt = null;
  }

  const scholarship = await Scholarship.findByIdAndUpdate(
    req.params.id,
    { $set: update },
    { new: true, runValidators: true, context: 'query' },
  );
  if (!scholarship) throw new HttpError(404, 'NOT_FOUND', 'Scholarship not found');
  res.json({ scholarship });
}

export async function deleteScholarship(req, res) {
  requireObjectId(req.params.id, 'Scholarship');
  const scholarship = await Scholarship.findByIdAndDelete(req.params.id);
  if (!scholarship) throw new HttpError(404, 'NOT_FOUND', 'Scholarship not found');
  await SavedScholarship.deleteMany({ scholarship: scholarship._id });
  res.status(204).end();
}

export async function setScholarshipVerification(req, res) {
  requireObjectId(req.params.id, 'Scholarship');
  const scholarship = await Scholarship.findById(req.params.id);
  if (!scholarship) throw new HttpError(404, 'NOT_FOUND', 'Scholarship not found');

  const isVerified = req.body.isVerified !== false;
  if (req.body.amountVerified === true && !scholarship.amountText) {
    throw new HttpError(
      422,
      'VALIDATION_ERROR',
      'An amount must be recorded before it can be marked verified',
    );
  }
  scholarship.isVerified = isVerified;
  scholarship.verifiedBy = isVerified ? req.admin._id : null;
  scholarship.verifiedAt = isVerified ? new Date() : null;
  scholarship.lastCheckedAt = new Date();
  if (typeof req.body.amountVerified === 'boolean') {
    scholarship.amountVerified = req.body.amountVerified;
  }
  await scholarship.save();
  res.json({ scholarship });
}

export async function updateScholarshipDeadline(req, res) {
  requireObjectId(req.params.id, 'Scholarship');
  const { lastDate, deadlineVerified } = req.body;
  if (deadlineVerified === true && !lastDate) {
    throw new HttpError(422, 'VALIDATION_ERROR', 'A deadline date is required before it can be verified');
  }

  const scholarship = await Scholarship.findById(req.params.id);
  if (!scholarship) throw new HttpError(404, 'NOT_FOUND', 'Scholarship not found');
  scholarship.lastDate = lastDate ? new Date(lastDate) : null;
  scholarship.deadlineVerified = Boolean(lastDate) && deadlineVerified === true;
  scholarship.lastCheckedAt = new Date();
  await scholarship.save();
  res.json({ scholarship });
}
