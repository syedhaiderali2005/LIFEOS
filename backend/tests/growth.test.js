import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../src/app.js';

const secret = 'phase6-growth-test-access-secret-at-least-32-characters';
const app = createApp({ clientOrigin: 'http://localhost:3000', accessSecret: secret, accessTtl: '15m' });
const token = jwt.sign({ sub: '507f1f77bcf86cd799439011' }, secret, { expiresIn: '5m' });
const auth = agent => agent.set('Authorization', `Bearer ${token}`);

test('Growth Center API requires authentication', async () => {
  assert.equal((await request(app).get('/api/v1/growth')).status, 401);
  assert.equal((await request(app).post('/api/v1/growth').send({})).status, 401);
});

test('Growth Center validates kind, title and progress before database access', async () => {
  const invalidKind = await auth(request(app).post('/api/v1/growth')).send({ title: 'Learn', kind: 'unknown' });
  assert.equal(invalidKind.status, 400);
  const invalidProgress = await auth(request(app).post('/api/v1/growth')).send({ title: 'Learn', kind: 'skill', progress: 101 });
  assert.equal(invalidProgress.status, 400);
  const emptyTitle = await auth(request(app).post('/api/v1/growth')).send({ title: ' ', kind: 'skill' });
  assert.equal(emptyTitle.status, 400);
});

test('Growth Center rejects malformed IDs before database access', async () => {
  const response = await auth(request(app).patch('/api/v1/growth/not-an-id')).send({ progress: 20 });
  assert.equal(response.status, 400);
});
