const HttpError = require('../utils/httpError');

const notFound = (req, res, next) => next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`));

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: { message: err.message, details: err.details } });
  }
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: { message: 'Malformed JSON body' } });
  if (err.message === 'Not allowed by CORS') return res.status(403).json({ error: { message: err.message } });
  console.error(err);
  return res.status(500).json({ error: { message: 'Internal server error' } });
}

module.exports = { notFound, errorHandler };
