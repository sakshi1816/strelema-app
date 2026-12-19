const toDto = (r) => r && ({
  id: r.id, clientRequestId: r.client_request_id, citizenName: r.citizen_name,
  mobile: r.mobile, wardId: r.ward_id, wardName: r.ward_name, category: r.category,
  sentiment: r.sentiment, notes: r.notes, status: r.status,
  createdAt: r.created_at, updatedAt: r.updated_at,
});
const BASE = 'FROM grievances g JOIN wards w ON w.id = g.ward_id';

module.exports = (db) => {
  const repo = {
    // All user input is bound as named parameters, never concatenated into SQL.
    list({ q, wardId, status, limit, offset }) {
      const where = [];
      const params = {};
      if (q) {
        where.push("(g.citizen_name LIKE @q ESCAPE '\\' OR w.name LIKE @q ESCAPE '\\')");
        params.q = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
      }
      if (wardId) { where.push('g.ward_id = @wardId'); params.wardId = wardId; }
      if (status) { where.push('g.status = @status'); params.status = status; }
      const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
      const total = db.prepare(`SELECT COUNT(*) AS n ${BASE} ${clause}`).get(params).n;
      const rows = db.prepare(
        `SELECT g.*, w.name AS ward_name ${BASE} ${clause}
         ORDER BY g.created_at DESC, g.id DESC LIMIT @limit OFFSET @offset`,
      ).all({ ...params, limit, offset });
      return { rows: rows.map(toDto), total };
    },
    findById: (id) => toDto(db.prepare(`SELECT g.*, w.name AS ward_name ${BASE} WHERE g.id = ?`).get(id)),
    findByRequestId: (key) => toDto(
      db.prepare(`SELECT g.*, w.name AS ward_name ${BASE} WHERE g.client_request_id = ?`).get(key),
    ),
    insert(g) {
      const now = new Date().toISOString();
      const info = db.prepare(
        `INSERT INTO grievances (client_request_id, citizen_name, mobile, ward_id, category,
           sentiment, notes, status, created_at, updated_at)
         VALUES (@clientRequestId, @citizenName, @mobile, @wardId, @category,
           @sentiment, @notes, @status, @createdAt, @createdAt)`,
      ).run({ status: 'Pending', createdAt: now, ...g });
      return repo.findById(info.lastInsertRowid);
    },
    updateStatus(id, status) {
      db.prepare('UPDATE grievances SET status = ?, updated_at = ? WHERE id = ?')
        .run(status, new Date().toISOString(), id);
      return repo.findById(id);
    },
  };
  return repo;
};
