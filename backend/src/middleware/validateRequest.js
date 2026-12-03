import { validationResult } from 'express-validator';
import HttpError from '../utils/HttpError.js';

export default function validateRequest(req, _res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    return next(new HttpError(
      422,
      'VALIDATION_ERROR',
      'One or more fields are invalid',
      result.array().map(({ path, msg }) => ({ field: path, message: msg })),
    ));
  }
  return next();
}
