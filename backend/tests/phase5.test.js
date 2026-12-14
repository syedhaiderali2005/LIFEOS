import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../src/app.js';

const secret = 'phase5-test-access-secret-with-more-than-32-characters';
const app = createApp({ clientOrigin: 'http://localhost:3000', accessSecret: secret, accessTtl: '15m' });
const token = jwt.sign({ sub: '507f1f77bcf86cd799439011' }, secret, { expiresIn: '5m' });
const auth = (agent) => agent.set('Authorization', `Bearer ${token}`);

test('Phase 5 domains reject unauthenticated access', async () => {
  for (const domain of ['finance', 'education', 'career', 'wellness', 'family', 'documents', 'knowledge', 'journal']) {
    const response = await request(app).get(`/api/v1/phase5/${domain}`);
    assert.equal(response.status, 401, `${domain} should require authentication`);
  }
});

test('Phase 5 rejects unknown domain names', async () => {
  const response = await auth(request(app).get('/api/v1/phase5/unknown'));
  assert.equal(response.status, 404);
});

test('Finance validation rejects missing or invalid amounts before database access', async () => {
  const response = await auth(request(app).post('/api/v1/phase5/finance')).send({
    title: 'Monthly groceries', metadata: { direction: 'expense', amount: -5, currency: 'PKR', category: 'Food' }
  });
  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Invalid entry data');
});

test('Wellness validation rejects unsupported metrics before database access', async () => {
  const response = await auth(request(app).post('/api/v1/phase5/wellness')).send({
    title: 'Daily check-in', metadata: { metric: 'diagnosis', value: 1 }
  });
  assert.equal(response.status, 400);
});

test('Document upload rejects unsupported MIME types', async () => {
  const response = await auth(request(app).post('/api/v1/phase5/documents/upload'))
    .set('Content-Type', 'application/octet-stream')
    .send(Buffer.from('not allowed'));
  assert.equal(response.status, 415);
});

test('Document upload rejects empty supported files', async () => {
  const response = await auth(request(app).post('/api/v1/phase5/documents/upload'))
    .set('Content-Type', 'text/plain')
    .send(Buffer.alloc(0));
  assert.equal(response.status, 400);
});

test('Document download requires authentication', async () => {
  const response = await request(app).get('/api/v1/phase5/documents/507f1f77bcf86cd799439011/download');
  assert.equal(response.status, 401);
});
