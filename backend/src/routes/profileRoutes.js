import { Router } from 'express';
import authenticate from '../middleware/authenticate.js';
import requireRole from '../middleware/requireRole.js';
import validateRequest from '../middleware/validateRequest.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getProfile, updateProfile } from '../controllers/profileController.js';
import { profileUpdateValidators } from './validators/profileValidators.js';

const router = Router();

router.use(authenticate, requireRole('user'));
router.get('/', asyncHandler(getProfile));
router.put('/', profileUpdateValidators, validateRequest, asyncHandler(updateProfile));

export default router;
