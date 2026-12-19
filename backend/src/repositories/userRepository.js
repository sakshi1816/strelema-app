module.exports = (db) => ({
  findByUsername: (username) => db.prepare('SELECT * FROM users WHERE username = ?').get(username),
});
