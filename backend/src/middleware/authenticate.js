import jwt from 'jsonwebtoken';
import { getEnv } from '../config/env.js';
import { Admin, User } from '../models/index.js';
import HttpError from '../utils/HttpError.js';
import asyncHandler from '../utils/asyncHandler.js';

export default asyncHandler(async (req, _res, next) => {
  const authorization = req.get('authorization');
  if (!authorization?.startsWith('Bearer ')) {
    throw new HttpError(401, 'AUTH_REQUIRED', 'A bearer access token is required');
  }

  let claims;
  try {
    claims = jwt.verify(authorization.slice(7), getEnv().jwtSecret);
  } catch {
    throw new HttpError(401, 'INVALID_TOKEN', 'The access token is invalid or expired');
  }

  if (!claims.sub || !['user', 'admin'].includes(claims.kind)) {
    throw new HttpError(401, 'INVALID_TOKEN', 'The access token is invalid or expired');
  }

  const principal = claims.kind === 'admin'
    ? await Admin.findById(claims.sub)
    : await User.findById(claims.sub);

  if (!principal) {
    throw new HttpError(401, 'INVALID_TOKEN', 'The access token is no longer valid');
  }

  req.auth = {
    id: principal.id,
    kind: claims.kind,
    role: principal.role,
  };
  if (claims.kind === 'admin') req.admin = principal;
  else req.user = principal;

  next();
});
