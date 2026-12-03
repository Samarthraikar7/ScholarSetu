import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { body } from 'express-validator';
import { login, register, me } from '../controllers/authController.js';
import authenticate from '../middleware/authenticate.js';
import validateRequest from '../middleware/validateRequest.js';
import asyncHandler from '../utils/asyncHandler.js';

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many authentication attempts. Try again later.',
    },
  },
});

const emailValidator = body('email')
  .isEmail().withMessage('Enter a valid email address')
  .bail()
  .normalizeEmail();

const passwordValidator = body('password')
  .isString().withMessage('Password must be a string')
  .bail()
  .isLength({ min: 8, max: 128 }).withMessage('Password must be between 8 and 128 characters');

const modernRegistration = [
  body('fullName')
    .isString().withMessage('Full name is required')
    .bail()
    .trim()
    .isLength({ min: 1, max: 120 }).withMessage('Full name must be 1 to 120 characters'),
  emailValidator,
  passwordValidator,
  body('accountType')
    .optional()
    .isIn(['student', 'citizen']).withMessage('Account type must be student or citizen'),
];

const legacyRegistration = [
  body('fullName')
    .optional({ values: 'falsy' })
    .isString().withMessage('Full name must be a string')
    .bail()
    .trim()
    .isLength({ min: 1, max: 120 }).withMessage('Full name must be 1 to 120 characters'),
  emailValidator,
  passwordValidator,
  body('accountType')
    .optional()
    .isIn(['student', 'citizen']).withMessage('Account type must be student or citizen'),
];

const loginValidation = [emailValidator, passwordValidator];
const authRouter = Router();
const legacyRouter = Router();

authRouter.post(
  '/register',
  authRateLimit,
  modernRegistration,
  validateRequest,
  asyncHandler(register),
);
authRouter.post(
  '/login',
  authRateLimit,
  loginValidation,
  validateRequest,
  asyncHandler(login),
);
authRouter.get('/me', authenticate, asyncHandler(me));

legacyRouter.post(
  '/register',
  authRateLimit,
  legacyRegistration,
  validateRequest,
  asyncHandler(register),
);
legacyRouter.post(
  '/login',
  authRateLimit,
  loginValidation,
  validateRequest,
  asyncHandler(login),
);

export { authRouter, legacyRouter };
