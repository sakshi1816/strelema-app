require('dotenv').config();

const isTest = process.env.NODE_ENV === 'test';
if (!process.env.JWT_SECRET && !isTest) {
  throw new Error('JWT_SECRET is not set. Copy .env.example to .env and set it.');
}

module.exports = {
  port: Number(process.env.PORT) || 4000,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  dbPath: process.env.DB_PATH || './data/constituency.db',
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173')
    .split(',').map((s) => s.trim()).filter(Boolean),
  seedPasswords: {
    admin: process.env.SEED_ADMIN_PASSWORD || 'Admin@12345',
    coordinator: process.env.SEED_COORDINATOR_PASSWORD || 'Coord@12345',
    viewer: process.env.SEED_VIEWER_PASSWORD || 'Viewer@12345',
  },
};
