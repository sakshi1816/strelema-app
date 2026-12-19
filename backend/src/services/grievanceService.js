const { CATEGORIES, SENTIMENTS, STATUSES } = require('../constants');
const HttpError = require('../utils/httpError');

const FIELDS = ['citizenName', 'mobile', 'wardId', 'category', 'sentiment', 'notes'];

module.exports = ({ grievanceRepository, constituencyRepository }) => {
  function parseCreate(body) {
    const b = body && typeof body === 'object' ? body : {};
    const errors = {};
    const citizenName = typeof b.citizenName === 'string' ? b.citizenName.trim().replace(/\s+/g, ' ') : '';
    if (citizenName.length < 2 || citizenName.length > 80) errors.citizenName = 'Enter the citizen name (2–80 characters).';
    const mobile = typeof b.mobile === 'string' ? b.mobile.trim() : '';
    if (!/^\d{10}$/.test(mobile)) errors.mobile = 'Mobile number must be exactly 10 digits.';
    const wardId = Number(b.wardId);
    if (!Number.isInteger(wardId) || !constituencyRepository.findWard(wardId)) errors.wardId = 'Select a valid ward.';
    if (!CATEGORIES.includes(b.category)) errors.category = 'Select a valid issue category.';
    if (!SENTIMENTS.includes(b.sentiment)) errors.sentiment = 'Select a valid sentiment.';
    const notes = b.notes == null ? '' : b.notes;
    if (typeof notes !== 'string' || notes.trim().length > 500) errors.notes = 'Notes must be text of up to 500 characters.';
    if (Object.keys(errors).length) throw new HttpError(400, 'Validation failed', errors);
    return { citizenName, mobile, wardId, category: b.category, sentiment: b.sentiment, notes: notes.trim() };
  }

  const samePayload = (existing, p) => FIELDS.every((f) => existing[f] === p[f]);

  return {
    list(query) {
      const page = query.page === undefined ? 1 : Number(query.page);
      const limit = query.limit === undefined ? 10 : Number(query.limit);
      if (!Number.isInteger(page) || page < 1) throw new HttpError(400, 'page must be a positive integer');
      if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new HttpError(400, 'limit must be between 1 and 50');
      let wardId;
      if (query.wardId) {
        wardId = Number(query.wardId);
        if (!Number.isInteger(wardId)) throw new HttpError(400, 'wardId must be an integer');
      }
      if (query.status && !STATUSES.includes(query.status)) throw new HttpError(400, `status must be one of: ${STATUSES.join(', ')}`);
      const q = typeof query.q === 'string' ? query.q.trim().slice(0, 80) : '';
      const { rows, total } = grievanceRepository.list({ q, wardId, status: query.status, limit, offset: (page - 1) * limit });
      return { data: rows, pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
    },

    create(body, headerKey) {
      const key = String(headerKey || (body && body.client_request_id) || '').trim();
      if (!key || key.length > 100) {
        throw new HttpError(400, 'Validation failed', { idempotencyKey: 'Send an Idempotency-Key header or client_request_id (max 100 chars).' });
      }
      const payload = parseCreate(body);
      const replay = (existing) => {
        if (!samePayload(existing, payload)) throw new HttpError(409, 'This idempotency key was already used with different data.');
        return { data: existing, replayed: true };
      };
      const existing = grievanceRepository.findByRequestId(key);
      if (existing) return replay(existing);
      try {
        return { data: grievanceRepository.insert({ ...payload, clientRequestId: key }), replayed: false };
      } catch (e) {
        if (e.code === 'SQLITE_CONSTRAINT_UNIQUE') return replay(grievanceRepository.findByRequestId(key)); // concurrent retry
        throw e;
      }
    },

    updateStatus(idParam, status) {
      const id = Number(idParam);
      if (!Number.isInteger(id) || id < 1) throw new HttpError(400, 'Grievance id must be a positive integer');
      if (!STATUSES.includes(status)) throw new HttpError(400, 'Validation failed', { status: `Status must be one of: ${STATUSES.join(', ')}` });
      if (!grievanceRepository.findById(id)) throw new HttpError(404, 'Grievance not found');
      return grievanceRepository.updateStatus(id, status);
    },
  };
};
