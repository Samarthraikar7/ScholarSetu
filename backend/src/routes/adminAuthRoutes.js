import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { body } from 'express-validator';
import { adminLogin } from '../controllers/authController.js';
import validateRequest from '../middleware/validateRequest.js';
import asyncHandler from '../utils/asyncHandler.js';

const router = Router();
const loginRateLimit = rateLimit({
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

router.post(
  '/login',
  loginRateLimit,
  body('email').isEmail().withMessage('Enter a valid email address').bail().normalizeEmail(),
  body('password')
    .isString().withMessage('Password must be a string')
    .bail()
    .isLength({ min: 1, max: 128 }).withMessage('Password is required'),
  validateRequest,
  asyncHandler(adminLogin),
);

export default router;
