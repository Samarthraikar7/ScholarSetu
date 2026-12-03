import mongoose from 'mongoose';
import { Scholarship } from '../models/index.js';
import {
  addAndClause,
  escapeRegex,
  getPagination,
  incomeOrUnrestricted,
  paginationResult,
  unrestrictedOrMatch,
} from '../utils/listQuery.js';
import HttpError from '../utils/HttpError.js';

const sortOptions = {
  newest: { createdAt: -1 },
  deadline: { lastDate: 1, createdAt: -1 },
  name: { name: 1 },
};

function buildFilter(query) {
  const filter = { isActive: true };
  if (query.level) filter.level = query.level;
  if (query.q) {
    const search = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [
      { name: search },
      { provider: search },
      { description: search },
    ];
  }

  if (query.state) {
    addAndClause(filter, unrestrictedOrMatch('states', query.state));
    addAndClause(filter, unrestrictedOrMatch('eligibility.allowedStates', query.state));
  }
  if (query.category) {
    addAndClause(filter, unrestrictedOrMatch('eligibility.allowedCategories', query.category));
  }
  if (query.educationLevel) {
    addAndClause(filter, unrestrictedOrMatch('eligibility.educationLevels', query.educationLevel));
  }
  if (query.course) {
    addAndClause(filter, unrestrictedOrMatch('eligibility.allowedCourses', query.course));
  }
  if (query.maxIncome !== undefined) {
    addAndClause(filter, incomeOrUnrestricted('eligibility.maxIncome', '$gte', query.maxIncome));
    addAndClause(filter, incomeOrUnrestricted('eligibility.minIncome', '$lte', query.maxIncome));
  }
  return filter;
}

export async function listScholarships(req, res) {
  const { page, limit, skip } = getPagination(req.query);
  const filter = buildFilter(req.query);
  const sort = sortOptions[req.query.sort] || sortOptions.newest;
  const [total, items] = await Promise.all([
    Scholarship.countDocuments(filter),
    Scholarship.find(filter).sort(sort).skip(skip).limit(limit).lean(),
  ]);
  res.json({ items, pagination: paginationResult(page, limit, total) });
}

export async function getScholarship(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new HttpError(400, 'INVALID_ID', 'Scholarship ID is invalid');
  }
  const scholarship = await Scholarship.findOne({
    _id: req.params.id,
    isActive: true,
  }).lean();
  if (!scholarship) throw new HttpError(404, 'NOT_FOUND', 'Scholarship not found');
  res.json({ scholarship });
}
