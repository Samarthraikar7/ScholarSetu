import mongoose from 'mongoose';
import { GovernmentScheme } from '../models/index.js';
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
  name: { name: 1 },
};

function buildFilter(query) {
  const filter = {};
  if (query.level) filter.level = query.level;
  if (query.q) {
    const search = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [
      { name: search },
      { description: search },
      { benefits: search },
    ];
  }
  if (query.state) {
    addAndClause(filter, { $or: [{ state: query.state }, { state: null }] });
    addAndClause(filter, unrestrictedOrMatch(
      'eligibilityCriteria.rules.allowedStates',
      query.state,
    ));
  }
  if (query.category) {
    addAndClause(filter, unrestrictedOrMatch(
      'eligibilityCriteria.rules.allowedCategories',
      query.category,
    ));
  }
  if (query.educationLevel) {
    addAndClause(filter, unrestrictedOrMatch(
      'eligibilityCriteria.rules.educationLevels',
      query.educationLevel,
    ));
  }
  if (query.course) {
    addAndClause(filter, unrestrictedOrMatch(
      'eligibilityCriteria.rules.allowedCourses',
      query.course,
    ));
  }
  if (query.maxIncome !== undefined) {
    addAndClause(filter, incomeOrUnrestricted(
      'eligibilityCriteria.rules.maxIncome',
      '$gte',
      query.maxIncome,
    ));
    addAndClause(filter, incomeOrUnrestricted(
      'eligibilityCriteria.rules.minIncome',
      '$lte',
      query.maxIncome,
    ));
  }
  return filter;
}

export async function listSchemes(req, res) {
  const { page, limit, skip } = getPagination(req.query);
  const filter = buildFilter(req.query);
  const [total, items] = await Promise.all([
    GovernmentScheme.countDocuments(filter),
    GovernmentScheme.find(filter)
      .sort(sortOptions[req.query.sort] || sortOptions.newest)
      .skip(skip)
      .limit(limit)
      .lean(),
  ]);
  res.json({ items, pagination: paginationResult(page, limit, total) });
}

export async function getScheme(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new HttpError(400, 'INVALID_ID', 'Scheme ID is invalid');
  }
  const scheme = await GovernmentScheme.findById(req.params.id).lean();
  if (!scheme) throw new HttpError(404, 'NOT_FOUND', 'Government scheme not found');
  res.json({ scheme });
}
