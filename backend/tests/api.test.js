process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'jest-only-secret';
process.env.SEED_ADMIN_PASSWORD = 'Admin#Test1';
process.env.SEED_COORDINATOR_PASSWORD = 'Coord#Test1';
process.env.SEED_VIEWER_PASSWORD = 'Viewer#Test1';

const request = require('supertest');
const config = require('../src/config');
const { createDb } = require('../src/db');
const { seed } = require('../src/seed');
const { createApp } = require('../src/app');

describe('seed configuration', () => {
  it('requires explicit passwords for every demo role', () => {
    const db = createDb(':memory:');
    const password = config.seedPasswords.viewer;
    config.seedPasswords.viewer = undefined;
    try {
      expect(() => seed(db, { reset: true })).toThrow('SEED_VIEWER_PASSWORD');
    } finally {
      config.seedPasswords.viewer = password;
      db.close();
    }
  });
});

let app;
beforeAll(() => {
  const db = createDb(':memory:');
  seed(db, { reset: true });
  app = createApp(db);
});

const valid = (over = {}) => ({
  citizenName: 'Test Citizen', mobile: '9876543210', wardId: 1,
  category: 'Water Supply', sentiment: 'Negative', notes: 'No water since morning', ...over,
});
const login = async (username, password) =>
  (await request(app).post('/api/auth/login').send({ username, password })).body.token;

describe('POST /api/grievances validation', () => {
  it('rejects bad mobile, ward and category with 400 and field errors', async () => {
    const res = await request(app).post('/api/grievances').set('Idempotency-Key', 'v-1')
      .send(valid({ mobile: '12345', wardId: 999, category: 'Nope' }));
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.details)).toEqual(expect.arrayContaining(['mobile', 'wardId', 'category']));
  });

  it('rejects requests without an idempotency key', async () => {
    const res = await request(app).post('/api/grievances').send(valid());
    expect(res.status).toBe(400);
  });
});

describe('idempotent grievance creation', () => {
  it('creates once (201), replays safely (200), and 409s on conflicting payload', async () => {
    const key = 'idem-abc-123';
    const first = await request(app).post('/api/grievances').set('Idempotency-Key', key).send(valid());
    const retry = await request(app).post('/api/grievances').set('Idempotency-Key', key).send(valid());
    const conflict = await request(app).post('/api/grievances').set('Idempotency-Key', key)
      .send(valid({ citizenName: 'Someone Else' }));

    expect(first.status).toBe(201);
    expect(retry.status).toBe(200);
    expect(retry.body.replayed).toBe(true);
    expect(retry.body.data.id).toBe(first.body.data.id);
    expect(conflict.status).toBe(409);

    const list = await request(app).get('/api/grievances').query({ q: 'Test Citizen' });
    expect(list.body.data.filter((g) => g.clientRequestId === key)).toHaveLength(1);
  });
});

describe('PATCH /api/grievances/:id/status (JWT + RBAC)', () => {
  it('returns 401 without a token', async () => {
    const res = await request(app).patch('/api/grievances/1/status').send({ status: 'Resolved' });
    expect(res.status).toBe(401);
  });

  it('returns 403 for the viewer role', async () => {
    const token = await login('viewer', 'Viewer#Test1');
    const res = await request(app).patch('/api/grievances/1/status').set('Authorization', `Bearer ${token}`).send({ status: 'Resolved' });
    expect(res.status).toBe(403);
  });

  it('lets a coordinator update status, and returns 400 / 404 for bad input', async () => {
    const token = await login('coordinator', 'Coord#Test1');
    const auth = { Authorization: `Bearer ${token}` };
    const ok = await request(app).patch('/api/grievances/1/status').set(auth).send({ status: 'Resolved' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.status).toBe('Resolved');
    expect((await request(app).patch('/api/grievances/1/status').set(auth).send({ status: 'Bogus' })).status).toBe(400);
    expect((await request(app).patch('/api/grievances/99999/status').set(auth).send({ status: 'Pending' })).status).toBe(404);
  });
});

describe('read endpoints', () => {
  it('serves constituency, analytics and filtered, paginated grievances', async () => {
    const c = await request(app).get('/api/constituency');
    expect(c.body.profile.leaderName).toBe('Siddharth Shirole');
    expect(c.body.totals.booths).toBeGreaterThan(0);

    const a = await request(app).get('/api/analytics');
    expect(a.body.grievanceStatus.total).toBeGreaterThan(0);
    expect(a.body.sentiment).toHaveLength(3);

    const g = await request(app).get('/api/grievances').query({ wardId: 1, status: 'Pending', limit: 5 });
    expect(g.status).toBe(200);
    expect(g.body.data.every((x) => x.wardId === 1 && x.status === 'Pending')).toBe(true);
    expect(g.body.pagination.limit).toBe(5);
  });

  it('is safe against SQL-injection-style search input', async () => {
    const res = await request(app).get('/api/grievances').query({ q: "' OR 1=1; DROP TABLE grievances;--" });
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(0);
  });
});
