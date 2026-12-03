import { Router } from 'express';
import { body } from 'express-validator';
import optionalAuthenticate from '../middleware/optionalAuthenticate.js';
import validateRequest from '../middleware/validateRequest.js';
import asyncHandler from '../utils/asyncHandler.js';
import { checkEligibility, validateEligibilityTarget } from '../controllers/eligibilityController.js';
import { eligibilityProfileValidators } from './validators/profileValidators.js';

const router = Router();

router.post(
  '/check',
  body('scholarshipId').optional().isString().withMessage('Scholarship ID must be text'),
  body('schemeId').optional().isString().withMessage('Scheme ID must be text'),
  ...eligibilityProfileValidators,
  validateRequest,
  validateEligibilityTarget,
  optionalAuthenticate,
  asyncHandler(checkEligibility),
);

export default router;
