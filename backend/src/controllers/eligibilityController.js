import mongoose from 'mongoose';
import { GovernmentScheme, Scholarship } from '../models/index.js';
import { evaluate } from '../services/eligibilityEngine.js';
import HttpError from '../utils/HttpError.js';

const profileFields = [
  'state',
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

function suppliedProfile(body) {
  const profile = {};
  for (const field of profileFields) {
    if (Object.prototype.hasOwnProperty.call(body, field)) profile[field] = body[field];
  }
  if (body.profile && typeof body.profile === 'object' && !Array.isArray(body.profile)) {
    for (const field of profileFields) {
      if (Object.prototype.hasOwnProperty.call(body.profile, field)) {
        profile[field] = body.profile[field];
      }
    }
  }
  return profile;
}

function hasSuppliedProfile(body) {
  return body.profile !== undefined
    || profileFields.some((field) => Object.prototype.hasOwnProperty.call(body, field));
}

function savedProfile(user) {
  return {
    state: user.state ?? null,
    ...(user.profile?.toObject ? user.profile.toObject() : user.profile || {}),
  };
}

function itemSummary(type, item) {
  if (type === 'scholarship') {
    return {
      id: item._id,
      name: item.name,
      provider: item.provider,
      level: item.level,
      isVerified: item.isVerified,
      applyUrl: item.applyUrl,
      officialWebsite: item.officialWebsite,
      documents: item.documents,
      amountText: item.amountText,
      amountVerified: item.amountVerified,
      lastDate: item.lastDate,
      deadlineVerified: item.deadlineVerified,
    };
  }
  return {
    id: item._id,
    name: item.name,
    level: item.level,
    state: item.state,
    isVerified: item.isVerified,
    officialWebsite: item.officialWebsite,
    documents: item.documents,
  };
}

function evaluateScheme(profile, scheme) {
  const eligibility = scheme.eligibilityCriteria?.rules || {};
  return evaluate(profile, {
    states: scheme.state ? [scheme.state] : [],
    eligibility,
  });
}

function buildResult(type, item, profile) {
  const result = type === 'scholarship'
    ? evaluate(profile, item)
    : evaluateScheme(profile, item);
  return { type, item: itemSummary(type, item), ...result };
}

function summarize(results) {
  return results.reduce((summary, result) => {
    if (result.status === 'ELIGIBLE') summary.eligible += 1;
    else if (result.status === 'NOT_ELIGIBLE') summary.notEligible += 1;
    else summary.partialInfo += 1;
    return summary;
  }, { eligible: 0, notEligible: 0, partialInfo: 0 });
}

export async function checkEligibility(req, res) {
  const { scholarshipId, schemeId } = req.body;
  if (scholarshipId && schemeId) {
    throw new HttpError(422, 'VALIDATION_ERROR', 'Choose either scholarshipId or schemeId, not both');
  }

  const profile = hasSuppliedProfile(req.body)
    ? suppliedProfile(req.body)
    : req.user
      ? savedProfile(req.user)
      : null;
  if (!profile) {
    throw new HttpError(400, 'PROFILE_REQUIRED', 'Provide a profile or sign in to use your saved profile');
  }

  let results;
  if (scholarshipId) {
    const scholarship = await Scholarship.findOne({
      _id: scholarshipId,
      isActive: true,
    }).lean();
    if (!scholarship) throw new HttpError(404, 'NOT_FOUND', 'Scholarship not found');
    results = [buildResult('scholarship', scholarship, profile)];
  } else if (schemeId) {
    const scheme = await GovernmentScheme.findById(schemeId).lean();
    if (!scheme) throw new HttpError(404, 'NOT_FOUND', 'Government scheme not found');
    results = [buildResult('scheme', scheme, profile)];
  } else {
    const [scholarships, schemes] = await Promise.all([
      Scholarship.find({ isActive: true }).limit(500).lean(),
      GovernmentScheme.find().limit(500).lean(),
    ]);
    results = [
      ...scholarships.map((item) => buildResult('scholarship', item, profile)),
      ...schemes.map((item) => buildResult('scheme', item, profile)),
    ];
  }

  res.json({ results, summary: summarize(results) });
}

export function validateEligibilityTarget(req, _res, next) {
  const { scholarshipId, schemeId } = req.body;
  if ((scholarshipId && !mongoose.isValidObjectId(scholarshipId))
    || (schemeId && !mongoose.isValidObjectId(schemeId))) {
    return next(new HttpError(400, 'INVALID_ID', 'Scholarship or scheme ID is invalid'));
  }
  return next();
}
