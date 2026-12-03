import mongoose from 'mongoose';
import {
  GovernmentScheme,
  SavedScholarship,
  Scholarship,
  User,
} from '../models/index.js';
import { escapeRegex, getPagination, paginationResult } from '../utils/listQuery.js';
import HttpError from '../utils/HttpError.js';

const editableUserFields = ['fullName', 'email', 'state', 'accountType'];
const editableProfileFields = [
  'age',
  'gender',
  'category',
  'annualFamilyIncome',
  'educationLevel',
  'course',
  'branch',
  'yearOfStudy',
  'collegeType',
  'disabilityStatus',
];

function requireObjectId(id) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new HttpError(400, 'INVALID_ID', 'User ID is invalid');
  }
}

export async function listAdminUsers(req, res) {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.accountType) filter.accountType = req.query.accountType;
  if (req.query.q) {
    const search = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [{ fullName: search }, { email: search }];
  }

  const [total, items] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter)
      .select('fullName email state accountType role profile createdAt updatedAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
  ]);
  res.json({ items, pagination: paginationResult(page, limit, total) });
}

export async function updateAdminUser(req, res) {
  requireObjectId(req.params.id);
  const user = await User.findById(req.params.id);
  if (!user) throw new HttpError(404, 'NOT_FOUND', 'User not found');

  let hasUpdate = false;
  for (const field of editableUserFields) {
    if (Object.prototype.hasOwnProperty.call(req.body, field)) {
      user[field] = req.body[field];
      hasUpdate = true;
    }
  }
  if (req.body.profile && typeof req.body.profile === 'object') {
    for (const field of editableProfileFields) {
      if (Object.prototype.hasOwnProperty.call(req.body.profile, field)) {
        user.profile[field] = req.body.profile[field];
        hasUpdate = true;
      }
    }
  }
  if (!hasUpdate) {
    throw new HttpError(422, 'VALIDATION_ERROR', 'Provide at least one editable user field');
  }

  await user.save();
  res.json({ user });
}

export async function deleteAdminUser(req, res) {
  requireObjectId(req.params.id);
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) throw new HttpError(404, 'NOT_FOUND', 'User not found');
  await SavedScholarship.deleteMany({ user: user._id });
  res.status(204).end();
}

export async function getAdminStats(_req, res) {
  const [
    users,
    scholarships,
    activeScholarships,
    verifiedScholarships,
    schemes,
    verifiedSchemes,
  ] = await Promise.all([
    User.countDocuments(),
    Scholarship.countDocuments(),
    Scholarship.countDocuments({ isActive: true }),
    Scholarship.countDocuments({ isVerified: true }),
    GovernmentScheme.countDocuments(),
    GovernmentScheme.countDocuments({ isVerified: true }),
  ]);
  res.json({
    stats: {
      users,
      scholarships,
      activeScholarships,
      verifiedScholarships,
      schemes,
      verifiedSchemes,
    },
  });
}
