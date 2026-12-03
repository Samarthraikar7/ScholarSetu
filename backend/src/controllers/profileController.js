import HttpError from '../utils/HttpError.js';

function publicProfile(user) {
  return {
    state: user.state ?? null,
    ...(user.profile?.toObject ? user.profile.toObject() : user.profile || {}),
  };
}

export function getProfile(req, res) {
  res.json({ profile: publicProfile(req.user) });
}

export async function updateProfile(req, res) {
  const data = req.body;
  const profile = data.profile || {};
  const allowedFields = [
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
  const hasState = Object.prototype.hasOwnProperty.call(data, 'state');
  const hasProfileFields = allowedFields.some((field) => (
    Object.prototype.hasOwnProperty.call(profile, field)
  ));

  if (!hasState && !hasProfileFields) {
    throw new HttpError(422, 'VALIDATION_ERROR', 'Provide at least one profile field to update');
  }

  if (hasState) req.user.state = data.state;
  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(profile, field)) {
      req.user.profile[field] = profile[field];
    }
  }

  await req.user.save();
  res.json({ profile: publicProfile(req.user) });
}
