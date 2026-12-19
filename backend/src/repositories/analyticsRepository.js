module.exports = (db) => ({
  sentimentCounts: () => db.prepare('SELECT sentiment AS label, COUNT(*) AS count FROM grievances GROUP BY sentiment').all(),
  wardCategoryStatusCounts: () => db.prepare(
    'SELECT ward_id AS wardId, category, status, COUNT(*) AS count FROM grievances GROUP BY ward_id, category, status',
  ).all(),
});
