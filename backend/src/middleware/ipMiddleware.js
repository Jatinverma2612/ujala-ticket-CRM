/**
 * Captures client IP address on incoming requests for Status Logger audit trails.
 */
export function attachClientIp(req, _res, next) {
  const forwarded = req.headers['x-forwarded-for'];
  const rawIp =
    typeof forwarded === 'string' && forwarded.length > 0
      ? forwarded.split(',')[0].trim()
      : req.socket?.remoteAddress || 'unknown';

  req.clientIp = rawIp.replace(/^::ffff:/, '');
  next();
}
