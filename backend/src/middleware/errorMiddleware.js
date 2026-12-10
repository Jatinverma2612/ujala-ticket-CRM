/**
 * Central Express error handler returning generic user-safe messages.
 */
export function errorHandler(err, _req, res, _next) {
  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    console.error('Unhandled server error:', err.message);
  }

  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? 'An internal server error occurred.' : err.message,
  });
}

export function notFoundHandler(_req, res) {
  res.status(404).json({
    success: false,
    message: 'Requested endpoint not found.',
  });
}
