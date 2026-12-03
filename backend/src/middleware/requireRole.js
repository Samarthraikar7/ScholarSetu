import HttpError from '../utils/HttpError.js';

export default function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.auth || !roles.includes(req.auth.role)) {
      return next(new HttpError(403, 'FORBIDDEN', 'You do not have permission to access this resource'));
    }
    return next();
  };
}
