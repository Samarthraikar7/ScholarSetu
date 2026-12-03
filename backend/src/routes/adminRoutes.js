import { Router } from 'express';
import { body, query } from 'express-validator';
import authenticate from '../middleware/authenticate.js';
import requireRole from '../middleware/requireRole.js';
import validateRequest from '../middleware/validateRequest.js';
import asyncHandler from '../utils/asyncHandler.js';
import HttpError from '../utils/HttpError.js';
import {
  createScholarship,
  deleteScholarship,
  getAdminScholarship,
  listAdminScholarships,
  setScholarshipVerification,
  updateScholarship,
  updateScholarshipDeadline,
} from '../controllers/adminScholarshipController.js';
import {
  createScheme,
  deleteScheme,
  getAdminScheme,
  listAdminSchemes,
  setSchemeVerification,
  updateScheme,
} from '../controllers/adminSchemeController.js';
import {
  deleteAdminUser,
  getAdminStats,
  listAdminUsers,
  updateAdminUser,
} from '../controllers/adminUserController.js';
import { profileFieldValidators } from './validators/profileValidators.js';

const router = Router();

function onlyBodyKeys(allowedFields) {
  const allowed = new Set(allowedFields);
  return (req, _res, next) => {
    if (req.body === undefined) req.body = {};
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return next(new HttpError(422, 'VALIDATION_ERROR', 'Request body must be an object'));
    }
    const unknown = Object.keys(req.body).filter((field) => !allowed.has(field));
    if (unknown.length > 0) {
      return next(new HttpError(
        422,
        'VALIDATION_ERROR',
        `Unsupported field: ${unknown[0]}`,
        unknown.map((field) => ({ field, message: 'This field cannot be changed here' })),
      ));
    }
    return next();
  };
}

function textValidator(field, { required = false, max = 5000, nullable = true } = {}) {
  const validator = body(field);
  if (!required) validator.optional({ nullable });
  return validator
    .isString().withMessage(`${field} must be text`)
    .bail()
    .trim()
    .isLength({ ...(required ? { min: 1 } : {}), max })
    .withMessage(`${field} is invalid`);
}

function arrayValidators(field, maxItems = 100) {
  return [
    body(field).optional({ nullable: true })
      .isArray({ max: maxItems }).withMessage(`${field} must be an array`),
    body(`${field}.*`).isString().withMessage(`${field} values must be text`)
      .bail().trim().isLength({ max: 500 }).withMessage(`${field} values are too long`),
  ];
}

function eligibilityRuleValidators(prefix) {
  const arrays = [
    'allowedCategories',
    'allowedStates',
    'educationLevels',
    'allowedCourses',
    'allowedGenders',
    'collegeTypes',
  ];
  return [
    ...arrays.flatMap((field) => arrayValidators(`${prefix}${field}`, 100)),
    body(`${prefix}maxIncome`).optional({ nullable: true }).isFloat({ min: 0 }).toFloat(),
    body(`${prefix}minIncome`).optional({ nullable: true }).isFloat({ min: 0 }).toFloat(),
    body(`${prefix}minAge`).optional({ nullable: true }).isInt({ min: 0, max: 120 }).toInt(),
    body(`${prefix}maxAge`).optional({ nullable: true }).isInt({ min: 0, max: 120 }).toInt(),
    body(`${prefix}minYear`).optional({ nullable: true }).isInt({ min: 1, max: 20 }).toInt(),
    body(`${prefix}maxYear`).optional({ nullable: true }).isInt({ min: 1, max: 20 }).toInt(),
    body(`${prefix}requiresDisability`).optional({ nullable: true })
      .isBoolean().withMessage('requiresDisability must be boolean or null').toBoolean(),
    textValidator(`${prefix}extraConditionsText`, { max: 5000 }),
  ];
}

function orderedBoundsValidator(path) {
  return body(path).optional({ nullable: true }).custom((value) => {
    for (const [minimumField, maximumField] of [
      ['minIncome', 'maxIncome'],
      ['minAge', 'maxAge'],
      ['minYear', 'maxYear'],
    ]) {
      const minimum = value[minimumField];
      const maximum = value[maximumField];
      if (Number.isFinite(minimum) && Number.isFinite(maximum) && minimum > maximum) {
        throw new Error(`${minimumField} cannot be greater than ${maximumField}`);
      }
    }
    return true;
  }).withMessage('Eligibility minimum cannot exceed its maximum');
}

function urlValidator(field) {
  return body(field).optional({ nullable: true, checkFalsy: true })
    .isURL({ require_protocol: true, protocols: ['http', 'https'] })
    .withMessage(`${field} must be an http or https URL`);
}

function scholarshipValidators(required) {
  return [
    body('name')
      .if((_value, { req }) => required || Object.prototype.hasOwnProperty.call(req.body, 'name'))
      .isString().withMessage('Name is required')
      .bail().trim().isLength({ min: 1, max: 200 }).withMessage('Name must be 1 to 200 characters'),
    body('level')
      .if((_value, { req }) => required || Object.prototype.hasOwnProperty.call(req.body, 'level'))
      .isIn(['Central', 'State', 'Private']).withMessage('Level is invalid'),
    textValidator('provider', { max: 200 }),
    textValidator('description', { max: 10000 }),
    textValidator('amountText', { max: 500, nullable: true }),
    ...arrayValidators('states'),
    ...arrayValidators('benefits'),
    ...arrayValidators('documents'),
    urlValidator('applyUrl'),
    urlValidator('officialWebsite'),
    urlValidator('sourceUrl'),
    body('startDate').optional({ nullable: true })
      .isISO8601({ strict: true }).withMessage('Start date must be a valid ISO date')
      .toDate(),
    body('isActive').optional().isBoolean().withMessage('isActive must be boolean').toBoolean(),
    body('eligibility').optional({ nullable: true })
      .isObject({ strict: true }).withMessage('Eligibility must be an object'),
    ...eligibilityRuleValidators('eligibility.'),
    orderedBoundsValidator('eligibility', 'minIncome', 'maxIncome'),
    ...(required ? [body('name').exists(), body('level').exists()] : []),
  ];
}

function schemeValidators(required) {
  return [
    body('name')
      .if((_value, { req }) => required || Object.prototype.hasOwnProperty.call(req.body, 'name'))
      .isString().withMessage('Name is required')
      .bail().trim().isLength({ min: 1, max: 200 }).withMessage('Name must be 1 to 200 characters'),
    body('level')
      .if((_value, { req }) => required || Object.prototype.hasOwnProperty.call(req.body, 'level'))
      .isIn(['Central', 'State']).withMessage('Level is invalid'),
    textValidator('state', { max: 100 }),
    textValidator('description', { max: 10000 }),
    textValidator('applicationProcedure', { max: 10000 }),
    ...arrayValidators('benefits'),
    ...arrayValidators('documents'),
    urlValidator('officialWebsite'),
    body('eligibilityCriteria').optional({ nullable: true })
      .isObject({ strict: true }).withMessage('Eligibility criteria must be an object'),
    body('eligibilityCriteria.text').optional({ nullable: true })
      .isString().withMessage('Eligibility text must be text').bail().trim().isLength({ max: 5000 }),
    body('eligibilityCriteria.rules').optional({ nullable: true })
      .isObject({ strict: true }).withMessage('Eligibility rules must be an object'),
    ...eligibilityRuleValidators('eligibilityCriteria.rules.'),
    orderedBoundsValidator('eligibilityCriteria.rules', 'minIncome', 'maxIncome'),
    ...(required ? [body('name').exists(), body('level').exists()] : []),
  ];
}

const paginationValidators = [
  query('q').optional().isString().bail().trim().isLength({ max: 100 }),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];

const scholarshipListValidators = [
  ...paginationValidators,
  query('isActive').optional().isBoolean().toBoolean(),
  query('isVerified').optional().isBoolean().toBoolean(),
];

const schemeListValidators = [
  ...paginationValidators,
  query('level').optional().isIn(['Central', 'State']),
  query('isVerified').optional().isBoolean().toBoolean(),
];

const userListValidators = [
  ...paginationValidators,
  query('accountType').optional().isIn(['student', 'citizen']),
];

const profilePatchFields = [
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

const userPatchValidators = [
  body('fullName').optional().isString().bail().trim().isLength({ min: 1, max: 120 }),
  body('email').optional().isEmail().withMessage('Enter a valid email address').bail().normalizeEmail(),
  body('state').optional({ nullable: true }).isString().bail().trim().isLength({ min: 1, max: 100 }),
  body('accountType').optional().isIn(['student', 'citizen']),
  body('profile').optional({ nullable: true }).isObject({ strict: true }),
  ...profileFieldValidators('profile.'),
];

const verifyValidators = [
  body('isVerified').optional().isBoolean().withMessage('isVerified must be boolean').toBoolean(),
  body('amountVerified').optional().isBoolean().withMessage('amountVerified must be boolean').toBoolean(),
];

const schemeVerifyValidators = [
  body('isVerified').optional().isBoolean().withMessage('isVerified must be boolean').toBoolean(),
];

const deadlineValidators = [
  body('lastDate').exists().withMessage('lastDate is required').bail().custom((value) => {
    if (value === null) return true;
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }).withMessage('lastDate must be a valid YYYY-MM-DD date or null'),
  body('lastDate').customSanitizer((value) => (
    value === null ? null : new Date(`${value}T00:00:00.000Z`)
  )),
  body('deadlineVerified').optional().isBoolean()
    .withMessage('deadlineVerified must be boolean').toBoolean(),
];

router.use(authenticate, requireRole('admin'));

router.get('/stats', asyncHandler(getAdminStats));

router.get(
  '/scholarships',
  scholarshipListValidators,
  validateRequest,
  asyncHandler(listAdminScholarships),
);
router.post(
  '/scholarships',
  onlyBodyKeys([
    'name', 'provider', 'level', 'states', 'description', 'benefits', 'amountText',
    'startDate', 'documents', 'applyUrl', 'officialWebsite', 'sourceUrl', 'isActive', 'eligibility',
  ]),
  scholarshipValidators(true),
  validateRequest,
  asyncHandler(createScholarship),
);
router.get('/scholarships/:id', asyncHandler(getAdminScholarship));
router.put(
  '/scholarships/:id',
  onlyBodyKeys([
    'name', 'provider', 'level', 'states', 'description', 'benefits', 'amountText',
    'startDate', 'documents', 'applyUrl', 'officialWebsite', 'sourceUrl', 'isActive', 'eligibility',
  ]),
  scholarshipValidators(false),
  validateRequest,
  asyncHandler(updateScholarship),
);
router.delete('/scholarships/:id', asyncHandler(deleteScholarship));
router.patch(
  '/scholarships/:id/verify',
  onlyBodyKeys(['isVerified', 'amountVerified']),
  verifyValidators,
  validateRequest,
  asyncHandler(setScholarshipVerification),
);
router.patch(
  '/scholarships/:id/deadline',
  onlyBodyKeys(['lastDate', 'deadlineVerified']),
  deadlineValidators,
  validateRequest,
  asyncHandler(updateScholarshipDeadline),
);

router.get('/schemes', schemeListValidators, validateRequest, asyncHandler(listAdminSchemes));
router.post(
  '/schemes',
  onlyBodyKeys([
    'name', 'level', 'state', 'description', 'benefits', 'eligibilityCriteria',
    'documents', 'applicationProcedure', 'officialWebsite',
  ]),
  schemeValidators(true),
  validateRequest,
  asyncHandler(createScheme),
);
router.get('/schemes/:id', asyncHandler(getAdminScheme));
router.put(
  '/schemes/:id',
  onlyBodyKeys([
    'name', 'level', 'state', 'description', 'benefits', 'eligibilityCriteria',
    'documents', 'applicationProcedure', 'officialWebsite',
  ]),
  schemeValidators(false),
  validateRequest,
  asyncHandler(updateScheme),
);
router.delete('/schemes/:id', asyncHandler(deleteScheme));
router.patch(
  '/schemes/:id/verify',
  onlyBodyKeys(['isVerified']),
  schemeVerifyValidators,
  validateRequest,
  asyncHandler(setSchemeVerification),
);

router.get('/users', userListValidators, validateRequest, asyncHandler(listAdminUsers));
router.patch(
  '/users/:id',
  onlyBodyKeys(['fullName', 'email', 'state', 'accountType', 'profile']),
  userPatchValidators,
  validateRequest,
  asyncHandler(updateAdminUser),
);
router.delete('/users/:id', asyncHandler(deleteAdminUser));

export default router;
