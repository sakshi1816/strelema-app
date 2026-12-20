/* Repeatable seed: `npm run seed` wipes and re-creates demo data. Ward figures are illustrative. */
const bcrypt = require('bcryptjs');
const config = require('./config');
const { createDb } = require('./db');
const { CATEGORIES, SENTIMENTS } = require('./constants');

const WARDS = [
  ['Shivajinagar Gaothan', 38200, 42, 27100], ['Model Colony', 41500, 46, 33800],
  ['Deccan Gymkhana', 36800, 40, 25200], ['Bhamburda', 34100, 38, 19900],
  ['Ghole Road', 39700, 44, 30400], ['Pune University Area', 33200, 36, 21500],
  ['Bhosale Nagar', 31500, 34, 17800],
];
const NAMES = ['Ramesh Kulkarni', 'Sunita Joshi', 'Amit Deshpande', 'Priya Patil', 'Vikas More',
  'Neha Gokhale', 'Sanjay Bhosale', 'Anjali Kale', 'Rahul Pawar', 'Meera Apte', 'Suresh Jadhav',
  'Kavita Naik', 'Prakash Shinde', 'Asha Gaikwad', 'Deepak Chavan', 'Smita Phadke'];
const NOTES = {
  'Water Supply': 'Low pressure and irregular supply in the morning.',
  'Roads & Potholes': 'Large potholes near the main junction.',
  'Drainage & Sanitation': 'Blocked drain overflowing after rain.',
  'Street Lighting': 'Streetlights not working for over a week.',
  'Garbage Collection': 'Garbage not collected for several days.',
  'Traffic & Parking': 'Illegal parking blocking the lane.',
  Healthcare: 'Request for a health camp in the locality.',
  Other: 'General civic concern raised by resident.',
};

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seed(db, { reset = false } = {}) {
  if (!reset && db.prepare('SELECT 1 FROM constituency_profile').get()) return false;
  const missingPasswords = Object.entries(config.seedPasswords)
    .filter(([, password]) => !password)
    .map(([role]) => `SEED_${role.toUpperCase()}_PASSWORD`);
  if (missingPasswords.length) {
    throw new Error(`Set ${missingPasswords.join(', ')} before seeding demo users.`);
  }

  const r = rng(2026);
  const pick = (arr) => arr[Math.floor(r() * arr.length)];
  db.transaction(() => {
    ['grievances', 'users', 'wards', 'constituency_profile'].forEach((t) => db.prepare(`DELETE FROM ${t}`).run());
    ['grievances', 'users', 'wards'].forEach((t) =>
      db.prepare(`DELETE FROM sqlite_sequence WHERE name = ?`).run(t));
    db.prepare('INSERT INTO constituency_profile VALUES (1, ?, ?, ?, ?)')
      .run('Siddharth Shirole', 'Shivajinagar', 'Pune', 'Maharashtra');
    const addWard = db.prepare('INSERT INTO wards (name, total_voters, booth_count, voters_contacted) VALUES (?, ?, ?, ?)');
    WARDS.forEach((w) => addWard.run(...w));

    const addUser = db.prepare('INSERT INTO users (username, display_name, password_hash, role) VALUES (?, ?, ?, ?)');
    [['admin', 'Constituency Office (Admin)', 'admin'], ['coordinator', 'Field Coordinator', 'coordinator'],
      ['viewer', 'Leadership Viewer', 'viewer']]
      .forEach(([u, d, role]) => addUser.run(u, d, bcrypt.hashSync(config.seedPasswords[role], 10), role));

    const addG = db.prepare(
      `INSERT INTO grievances (client_request_id, citizen_name, mobile, ward_id, category, sentiment,
         notes, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (let i = 1; i <= 60; i += 1) {
      const category = pick(CATEGORIES);
      const x = r();
      const status = x < 0.42 ? 'Resolved' : x < 0.62 ? 'In Progress' : 'Pending';
      const sentiment = status === 'Resolved' && r() < 0.6 ? 'Positive' : pick(SENTIMENTS);
      const created = new Date(Date.now() - Math.floor(r() * 45 * 864e5)).toISOString();
      addG.run(`seed-${i}`, pick(NAMES), `9${String(Math.floor(r() * 1e9)).padStart(9, '0')}`,
        1 + Math.floor(r() * WARDS.length), category, sentiment, NOTES[category], status, created, created);
    }
  })();
  return true;
}

module.exports = { seed };

if (require.main === module) {
  const db = createDb(config.dbPath);
  seed(db, { reset: true });
  console.log(`Seeded ${config.dbPath}: 7 wards, 60 grievances, 3 users (admin/coordinator/viewer).`);
}
