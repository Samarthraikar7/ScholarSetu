import { Router } from 'express';
import authenticate from '../middleware/authenticate.js';
import requireRole from '../middleware/requireRole.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  listSavedScholarships,
  removeSavedScholarship,
  saveScholarship,
} from '../controllers/savedScholarshipController.js';

const router = Router();

router.use(authenticate, requireRole('user'));
router.get('/', asyncHandler(listSavedScholarships));
router.post('/:scholarshipId', asyncHandler(saveScholarship));
router.delete('/:scholarshipId', asyncHandler(removeSavedScholarship));

export default router;
