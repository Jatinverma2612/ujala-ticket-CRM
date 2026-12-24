/**
 * Central Express error handler mapping known parser/DB errors cleanly
 * and returning generic user-safe messages for unexpected failures.
 */
export function errorHandler(err, _req, res, _next) {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON request payload.',
    });
  }

  if (err?.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Request payload is too large.',
    });
  }

  if (err?.name === 'ValidationError') {
    const firstIssue = Object.values(err.errors || {})[0];
    return res.status(400).json({
      success: false,
      message: firstIssue?.message || 'Validation failed.',
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid identifier or parameter format.',
    });
  }

  if (err?.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'A record with that unique value already exists.',
    });
  }

  const statusCode = err?.statusCode || err?.status || 500;
  if (statusCode >= 500) {
    console.error('Unhandled server error:', err?.message || err);
  }

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500
        ? 'An internal server error occurred.'
        : err?.message || 'Request failed.',
  });
}

export function notFoundHandler(_req, res) {
  res.status(404).json({
    success: false,
    message: 'Requested endpoint not found.',
  });
}
