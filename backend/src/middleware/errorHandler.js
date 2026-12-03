export function notFoundHandler(req, _res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  error.code = 'NOT_FOUND';
  next(error);
}

export function errorHandler(error, _req, res, _next) {
  if (res.headersSent) return;

  let status = error.status || error.statusCode || 500;
  let code = error.code || 'INTERNAL_SERVER_ERROR';
  let message = status >= 500 ? 'An unexpected server error occurred' : error.message;
  let details = error.details;

  if (error.name === 'ValidationError') {
    status = 422;
    code = 'VALIDATION_ERROR';
    message = 'One or more fields are invalid';
    details = Object.values(error.errors).map(({ path, message: fieldMessage }) => ({
      field: path,
      message: fieldMessage,
    }));
  } else if (error.code === 11000) {
    status = 409;
    code = 'DUPLICATE_RESOURCE';
    message = 'An account with this email already exists';
  } else if (error.name === 'CastError') {
    status = 400;
    code = 'INVALID_VALUE';
    message = 'A request value is invalid';
  } else if (error.type === 'entity.parse.failed') {
    status = 400;
    code = 'INVALID_JSON';
    message = 'Request body must contain valid JSON';
  }

  const payload = { error: { code, message } };
  if (details) payload.error.details = details;
  if (status >= 500) console.error(error);
  res.status(status).json(payload);
}
