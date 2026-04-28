export function errorHandler(err, req, res, _next) {
  // ValidationError thrown by validation helpers
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error:   'VALIDATION_ERROR',
      message: err.message || 'Validation failed',
      details: err.details ?? [],
    })
  }

  // Errors explicitly thrown with a status code (e.g. createHttpError)
  const status = err.status || err.statusCode || 500
  const code   = err.errorCode || (status === 404 ? 'NOT_FOUND' : 'INTERNAL_ERROR')

  if (status < 500) {
    return res.status(status).json({ error: code, message: err.message || 'Request error' })
  }

  // Unexpected server errors — log the full stack
  console.error(`[ERROR] ${req.method} ${req.originalUrl}`, err)
  res.status(500).json({ error: 'INTERNAL_ERROR', message: 'Internal server error' })
}
