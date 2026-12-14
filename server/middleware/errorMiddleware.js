const notFound = (req, res, next) => {
  const err = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  err.statusCode = 404;
  next(err);
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || (res.statusCode && res.statusCode !== 200 ? res.statusCode : 500);
  let message = err.message || 'An unexpected error occurred.';

  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource identifier.';
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `An entry with this ${field} already exists.`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
  } else if (err.name === 'MulterError') {
    statusCode = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'Image size must be 5MB or less.' : err.message;
  } else if (err.name === 'VersionError') {
    statusCode = 409;
    message = 'This record was just updated. Please try saving again.';
  }

  // Log full details server-side only; never expose stack traces or internals in HTTP responses
  if (statusCode >= 500) {
    console.error('[Server Error]', err.message);
    message = 'Internal server error. Please try again later.';
  }

  res.status(statusCode).json({
    message,
  });
};

module.exports = { notFound, errorHandler };
