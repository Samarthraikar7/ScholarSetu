import { body } from 'express-validator';

const genderValues = ['female', 'male', 'other', 'prefer_not_to_say'];

export function profileFieldValidators(prefix) {
  const path = (field) => `${prefix}${field}`;
  return [
    body(path('age')).optional({ nullable: true })
      .isInt({ min: 0, max: 120 }).withMessage('Age must be between 0 and 120')
      .toInt(),
    body(path('gender')).optional({ nullable: true })
      .isIn(genderValues).withMessage('Gender is invalid'),
    body(path('category')).optional({ nullable: true })
      .isString().withMessage('Category must be text')
      .bail().trim().isLength({ max: 80 }).withMessage('Category is too long'),
    body(path('annualFamilyIncome')).optional({ nullable: true })
      .isFloat({ min: 0 }).withMessage('Annual family income must be a non-negative number')
      .toFloat(),
    body(path('educationLevel')).optional({ nullable: true })
      .isString().withMessage('Education level must be text')
      .bail().trim().isLength({ max: 100 }).withMessage('Education level is too long'),
    body(path('course')).optional({ nullable: true })
      .isString().withMessage('Course must be text')
      .bail().trim().isLength({ max: 120 }).withMessage('Course is too long'),
    body(path('branch')).optional({ nullable: true })
      .isString().withMessage('Branch must be text')
      .bail().trim().isLength({ max: 120 }).withMessage('Branch is too long'),
    body(path('yearOfStudy')).optional({ nullable: true })
      .isInt({ min: 1, max: 20 }).withMessage('Year of study must be between 1 and 20')
      .toInt(),
    body(path('collegeType')).optional({ nullable: true })
      .isString().withMessage('College type must be text')
      .bail().trim().isLength({ max: 100 }).withMessage('College type is too long'),
    body(path('disabilityStatus')).optional({ nullable: true })
      .isBoolean().withMessage('Disability status must be true or false')
      .toBoolean(),
  ];
}

const stateValidator = body('state').optional({ nullable: true })
  .isString().withMessage('State must be text')
  .bail().trim().isLength({ min: 1, max: 100 }).withMessage('State must be 1 to 100 characters');

const nestedStateValidator = body('profile.state').optional({ nullable: true })
  .isString().withMessage('State must be text')
  .bail().trim().isLength({ min: 1, max: 100 }).withMessage('State must be 1 to 100 characters');

export const profileUpdateValidators = [
  stateValidator,
  body('profile').optional({ nullable: true })
    .isObject({ strict: true }).withMessage('Profile must be an object'),
  nestedStateValidator,
  ...profileFieldValidators('profile.'),
];

export const eligibilityProfileValidators = [
  stateValidator,
  body('profile').optional({ nullable: true })
    .isObject({ strict: true }).withMessage('Profile must be an object'),
  nestedStateValidator,
  ...profileFieldValidators('profile.'),
  ...profileFieldValidators(''),
];
