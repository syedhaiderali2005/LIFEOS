import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../src/app.js';

const secret = 'test-access-secret-for-lifegraph-tests-that-is-long-123';
const app = createApp({
  clientOrigin: 'http://localhost:3000',
  accessSecret: secret,
  refreshSecret: 'test-refresh-secret-for-lifegraph-tests-different-123',
  accessTtl: '15m',
  refreshTtlDays: 30,
  cookieSecure: false,
  aiProvider: 'openai',
  aiApiKey: '',
  aiModel: 'gpt-4o-mini'
});
const token = jwt.sign({ sub: '507f1f77bcf86cd799439011' }, secret, { expiresIn: '5m' });
const auth = { Authorization: `Bearer ${token}` };

 test('LifeGraph endpoints require authentication', async () => {
  const response = await request(app).get('/api/v1/intelligence/graph');
  assert.equal(response.status, 401);
});

test('LifeGraph rejects malformed relationship identifiers before database access', async () => {
  const response = await request(app)
    .post('/api/v1/intelligence/relations')
    .set(auth)
    .send({ sourceResourceId: 'bad', targetResourceId: 'also-bad', relationType: 'supports' });
  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Invalid relationship data.');
});

test('LifeGraph rejects a resource related to itself', async () => {
  const id = '507f1f77bcf86cd799439011';
  const response = await request(app)
    .post('/api/v1/intelligence/relations')
    .set(auth)
    .send({ sourceResourceId: id, targetResourceId: id, relationType: 'supports' });
  assert.equal(response.status, 400);
  assert.equal(response.body.code, 'SELF_RELATION');
});

test('LifeGraph rejects unsupported relationship types', async () => {
  const response = await request(app)
    .post('/api/v1/intelligence/relations')
    .set(auth)
    .send({
      sourceResourceId: '507f1f77bcf86cd799439011',
      targetResourceId: '507f1f77bcf86cd799439012',
      relationType: 'magically_creates'
    });
  assert.equal(response.status, 400);
});

test('LifeGraph rejects malformed relationship IDs on delete', async () => {
  const response = await request(app)
    .delete('/api/v1/intelligence/relations/not-an-id')
    .set(auth);
  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Invalid relationship ID.');
});
