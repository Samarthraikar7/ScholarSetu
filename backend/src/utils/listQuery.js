import HttpError from './HttpError.js';

export function getPagination(query) {
  const page = Number.parseInt(query.page || '1', 10);
  const limit = Number.parseInt(query.limit || '12', 10);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new HttpError(422, 'VALIDATION_ERROR', 'Page must be positive and limit must be between 1 and 100');
  }
  return { page, limit, skip: (page - 1) * limit };
}

export function paginationResult(page, limit, total) {
  return {
    page,
    limit,
    total,
    pages: Math.ceil(total / limit),
  };
}

export function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function addAndClause(filter, clause) {
  if (!filter.$and) filter.$and = [];
  filter.$and.push(clause);
}

export function unrestrictedOrMatch(path, value) {
  return {
    $or: [
      { [path]: { $in: [value, 'ALL'] } },
      { [path]: { $size: 0 } },
      { [path]: null },
    ],
  };
}

export function incomeOrUnrestricted(path, operator, value) {
  return {
    $or: [
      { [path]: { [operator]: value } },
      { [path]: null },
    ],
  };
}
