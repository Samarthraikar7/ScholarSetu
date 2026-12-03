import { Router } from 'express';
import { query } from 'express-validator';
import validateRequest from '../middleware/validateRequest.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getScheme, listSchemes } from '../controllers/schemeController.js';

const router = Router();

const listValidators = [
  query('state').optional().isString().bail().trim().isLength({ min: 1, max: 100 }),
  query('category').optional().isString().bail().trim().isLength({ min: 1, max: 80 }),
  query('educationLevel').optional().isString().bail().trim().isLength({ min: 1, max: 100 }),
  query('course').optional().isString().bail().trim().isLength({ min: 1, max: 120 }),
  query('level').optional().isIn(['Central', 'State']),
  query('q').optional().isString().bail().trim().isLength({ max: 100 }),
  query('maxIncome').optional().isFloat({ min: 0 }).toFloat(),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  query('sort').optional().isIn(['newest', 'name']),
];

router.get('/search', listValidators, validateRequest, asyncHandler(listSchemes));
router.get('/', listValidators, validateRequest, asyncHandler(listSchemes));
router.get('/:id', asyncHandler(getScheme));

export default router;
