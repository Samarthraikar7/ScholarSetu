import mongoose from 'mongoose';
import { GovernmentScheme } from '../models/index.js';
import {
  escapeRegex,
  getPagination,
  paginationResult,
} from '../utils/listQuery.js';
import HttpError from '../utils/HttpError.js';

const editableFields = [
  'name',
  'level',
  'state',
  'description',
  'benefits',
  'eligibilityCriteria',
  'documents',
  'applicationProcedure',
  'officialWebsite',
];

function pickFields(source) {
  return Object.fromEntries(editableFields
    .filter((field) => Object.prototype.hasOwnProperty.call(source, field))
    .map((field) => [field, source[field]]));
}

function requireObjectId(id) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new HttpError(400, 'INVALID_ID', 'Scheme ID is invalid');
  }
}

export async function listAdminSchemes(req, res) {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.level) filter.level = req.query.level;
  if (req.query.isVerified !== undefined) filter.isVerified = req.query.isVerified;
  if (req.query.q) {
    const search = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [{ name: search }, { description: search }];
  }
  const [total, items] = await Promise.all([
    GovernmentScheme.countDocuments(filter),
    GovernmentScheme.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(limit).lean(),
  ]);
  res.json({ items, pagination: paginationResult(page, limit, total) });
}

export async function getAdminScheme(req, res) {
  requireObjectId(req.params.id);
  const scheme = await GovernmentScheme.findById(req.params.id).lean();
  if (!scheme) throw new HttpError(404, 'NOT_FOUND', 'Government scheme not found');
  res.json({ scheme });
}

export async function createScheme(req, res) {
  const scheme = await GovernmentScheme.create({
    ...pickFields(req.body),
    isVerified: false,
  });
  res.status(201).json({ scheme });
}

export async function updateScheme(req, res) {
  requireObjectId(req.params.id);
  const update = pickFields(req.body);
  if (Object.keys(update).length === 0) {
    throw new HttpError(422, 'VALIDATION_ERROR', 'Provide at least one editable scheme field');
  }
  update.isVerified = false;
  const scheme = await GovernmentScheme.findByIdAndUpdate(
    req.params.id,
    { $set: update },
    { new: true, runValidators: true, context: 'query' },
  );
  if (!scheme) throw new HttpError(404, 'NOT_FOUND', 'Government scheme not found');
  res.json({ scheme });
}

export async function deleteScheme(req, res) {
  requireObjectId(req.params.id);
  const scheme = await GovernmentScheme.findByIdAndDelete(req.params.id);
  if (!scheme) throw new HttpError(404, 'NOT_FOUND', 'Government scheme not found');
  res.status(204).end();
}

export async function setSchemeVerification(req, res) {
  requireObjectId(req.params.id);
  const scheme = await GovernmentScheme.findById(req.params.id);
  if (!scheme) throw new HttpError(404, 'NOT_FOUND', 'Government scheme not found');
  scheme.isVerified = req.body.isVerified !== false;
  await scheme.save();
  res.json({ scheme });
}
