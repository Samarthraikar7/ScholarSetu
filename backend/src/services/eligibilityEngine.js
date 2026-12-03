const DAY_MS = 24 * 60 * 60 * 1000;
const CLOSING_SOON_DAYS = 7;
const textFields = [
  ['category', 'allowedCategories', 'category'],
  ['educationLevel', 'educationLevels', 'education level'],
  ['course', 'allowedCourses', 'course'],
  ['gender', 'allowedGenders', 'gender'],
  ['collegeType', 'collegeTypes', 'college type'],
];

function isMissing(value) {
  return value === undefined || value === null
    || (typeof value === 'string' && value.trim() === '');
}

function normalized(value) {
  return String(value).trim().toLocaleLowerCase('en-IN');
}

function valuesFrom(profile, field) {
  if (!isMissing(profile[field])) return profile[field];
  return profile.profile?.[field];
}

function formatRupees(value) {
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(value)}`;
}

function addListCheck(checks, profile, field, allowedValues, label) {
  const allowed = Array.isArray(allowedValues)
    ? allowedValues.filter((value) => !isMissing(value))
    : [];
  if (allowed.length === 0) return;

  const userValue = valuesFrom(profile, field);
  if (isMissing(userValue)) {
    checks.push({
      rule: field,
      passed: null,
      status: 'missing',
      userValue: null,
      requiredValue: allowed,
      reason: `Please provide your ${label} to check this requirement.`,
    });
    return;
  }

  const passed = allowed.some((value) => normalized(value) === normalized(userValue));
  checks.push({
    rule: field,
    passed,
    status: passed ? 'passed' : 'failed',
    userValue,
    requiredValue: allowed,
    reason: passed
      ? `Your ${label} (${userValue}) meets this requirement.`
      : `Your ${label} (${userValue}) does not match the allowed value${allowed.length === 1 ? '' : 's'}: ${allowed.join(', ')}.`,
  });
}

function dateOnlyUtc(date) {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function getDeadlineStatus(scholarship, now) {
  const verified = scholarship.deadlineVerified === true;
  const dateValue = scholarship.lastDate;
  const date = dateValue ? new Date(dateValue) : null;
  const validDate = date && Number.isFinite(date.getTime());
  let status = 'not announced';
  let lastDate = null;

  if (validDate) {
    lastDate = date.toISOString().slice(0, 10);
    const remainingDays = Math.floor((dateOnlyUtc(date) - dateOnlyUtc(now)) / DAY_MS);
    if (remainingDays < 0) status = 'closed';
    else if (remainingDays <= CLOSING_SOON_DAYS) status = 'closing soon';
    else status = 'open';
  }

  const verificationNote = verified
    ? ''
    : ' Deadline information is unverified; confirm it on the official website.';
  const messages = {
    open: `Applications are open until ${lastDate}.${verificationNote}`,
    'closing soon': `The deadline is approaching: ${lastDate}.${verificationNote}`,
    closed: `The listed deadline (${lastDate}) has passed.${verificationNote}`,
    'not announced': `The deadline has not been announced.${verificationNote}`,
  };

  return { status, verified, lastDate, message: messages[status] };
}

function addStateCheck(checks, profile, scholarship) {
  const constraints = [
    Array.isArray(scholarship.states) ? scholarship.states : [],
    Array.isArray(scholarship.eligibility?.allowedStates)
      ? scholarship.eligibility.allowedStates
      : [],
  ].map((values) => values.filter((value) => !isMissing(value)))
    .filter((values) => values.length > 0
      && !values.some((value) => normalized(value) === 'all'));

  if (constraints.length === 0) return;
  const state = valuesFrom(profile, 'state');
  const requiredValue = constraints.length === 1
    ? constraints[0]
    : { scholarshipStates: constraints[0], eligibilityStates: constraints[1] };

  if (isMissing(state)) {
    checks.push({
      rule: 'state',
      passed: null,
      status: 'missing',
      userValue: null,
      requiredValue,
      reason: 'Please provide your state to check this requirement.',
    });
    return;
  }

  const passed = constraints.every((allowed) => allowed
    .some((value) => normalized(value) === normalized(state)));
  checks.push({
    rule: 'state',
    passed,
    status: passed ? 'passed' : 'failed',
    userValue: state,
    requiredValue,
    reason: passed
      ? `Your state (${state}) meets this requirement.`
      : `Your state (${state}) is outside the scheme's allowed state list.`,
  });
}

function addIncomeCheck(checks, profile, eligibility) {
  const hasMinimum = Number.isFinite(eligibility.minIncome);
  const hasMaximum = Number.isFinite(eligibility.maxIncome);
  if (!hasMinimum && !hasMaximum) return;

  const income = valuesFrom(profile, 'annualFamilyIncome');
  const requiredValue = {
    ...(hasMinimum ? { minIncome: eligibility.minIncome } : {}),
    ...(hasMaximum ? { maxIncome: eligibility.maxIncome } : {}),
  };

  if (!Number.isFinite(income)) {
    checks.push({
      rule: 'annualFamilyIncome',
      passed: null,
      status: 'missing',
      userValue: isMissing(income) ? null : income,
      requiredValue,
      reason: 'Please provide your annual family income to check this requirement.',
    });
    return;
  }

  const passed = (!hasMinimum || income >= eligibility.minIncome)
    && (!hasMaximum || income <= eligibility.maxIncome);
  let reason = 'Your annual family income meets this requirement.';
  if (hasMaximum && income > eligibility.maxIncome) {
    reason = `Your family income (${formatRupees(income)}) exceeds the limit (${formatRupees(eligibility.maxIncome)}).`;
  } else if (hasMinimum && income < eligibility.minIncome) {
    reason = `Your family income (${formatRupees(income)}) is below the minimum (${formatRupees(eligibility.minIncome)}).`;
  }

  checks.push({
    rule: 'annualFamilyIncome',
    passed,
    status: passed ? 'passed' : 'failed',
    userValue: income,
    requiredValue,
    reason,
  });
}

function addRangeCheck(checks, profile, field, minimum, maximum, label) {
  const hasMinimum = Number.isFinite(minimum);
  const hasMaximum = Number.isFinite(maximum);
  if (!hasMinimum && !hasMaximum) return;

  const value = valuesFrom(profile, field);
  const requiredValue = {
    ...(hasMinimum ? { minimum } : {}),
    ...(hasMaximum ? { maximum } : {}),
  };
  if (!Number.isFinite(value)) {
    checks.push({
      rule: field,
      passed: null,
      status: 'missing',
      userValue: isMissing(value) ? null : value,
      requiredValue,
      reason: `Please provide your ${label} to check this requirement.`,
    });
    return;
  }

  const passed = (!hasMinimum || value >= minimum) && (!hasMaximum || value <= maximum);
  let reason = `Your ${label} (${value}) meets this requirement.`;
  if (hasMinimum && value < minimum) {
    reason = `Your ${label} (${value}) is below the minimum (${minimum}).`;
  } else if (hasMaximum && value > maximum) {
    reason = `Your ${label} (${value}) exceeds the maximum (${maximum}).`;
  }
  checks.push({
    rule: field,
    passed,
    status: passed ? 'passed' : 'failed',
    userValue: value,
    requiredValue,
    reason,
  });
}

function addDisabilityCheck(checks, profile, requiresDisability) {
  if (requiresDisability !== true) return;
  const userValue = valuesFrom(profile, 'disabilityStatus');
  if (typeof userValue !== 'boolean') {
    checks.push({
      rule: 'disabilityStatus',
      passed: null,
      status: 'missing',
      userValue: isMissing(userValue) ? null : userValue,
      requiredValue: true,
      reason: 'Please state whether you have a disability to check this requirement.',
    });
    return;
  }

  checks.push({
    rule: 'disabilityStatus',
    passed: userValue,
    status: userValue ? 'passed' : 'failed',
    userValue,
    requiredValue: true,
    reason: userValue
      ? 'Your disability status meets this requirement.'
      : 'This opportunity requires disability status, but your profile indicates otherwise.',
  });
}

export function evaluate(userProfile, scholarship, now = new Date()) {
  if (!userProfile || typeof userProfile !== 'object' || !scholarship || typeof scholarship !== 'object') {
    throw new TypeError('A user profile and scholarship are required');
  }

  const eligibility = scholarship.eligibility || {};
  const checks = [];

  addStateCheck(checks, userProfile, scholarship);
  for (const [field, ruleField, label] of textFields) {
    addListCheck(checks, userProfile, field, eligibility[ruleField], label);
  }
  addIncomeCheck(checks, userProfile, eligibility);
  addRangeCheck(checks, userProfile, 'yearOfStudy', eligibility.minYear, eligibility.maxYear, 'year of study');
  addRangeCheck(checks, userProfile, 'age', eligibility.minAge, eligibility.maxAge, 'age');
  addDisabilityCheck(checks, userProfile, eligibility.requiresDisability);

  const hasFailure = checks.some((check) => check.status === 'failed');
  const hasMissing = checks.some((check) => check.status === 'missing');
  const status = hasMissing
    ? 'PARTIAL_INFO'
    : hasFailure
      ? 'NOT_ELIGIBLE'
      : 'ELIGIBLE';

  return {
    status,
    checks,
    deadlineStatus: getDeadlineStatus(scholarship, now),
  };
}
