import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../src/app.js';

const secret = 'test-access-secret-that-is-long-enough-for-ai-tests-123';
const app = createApp({
  clientOrigin: 'http://localhost:3000',
  accessSecret: secret,
  refreshSecret: 'test-refresh-secret-that-is-different-and-long-123',
  accessTtl: '15m',
  refreshTtlDays: 30,
  cookieSecure: false,
  aiProvider: 'openai',
  aiApiKey: '',
  aiModel: 'gpt-4o-mini'
});
const token = jwt.sign({ sub: '507f1f77bcf86cd799439011' }, secret, { expiresIn: '5m' });

test('AI routes reject unauthenticated requests', async () => {
  const response = await request(app).get('/api/v1/ai/status');
  assert.equal(response.status, 401);
});

test('AI status safely reports disabled when no provider key is configured', async () => {
  const response = await request(app)
    .get('/api/v1/ai/status')
    .set('Authorization', `Bearer ${token}`);
  assert.equal(response.status, 200);
  assert.equal(response.body.enabled, false);
  assert.equal(response.body.provider, 'openai');
});

test('AI chat returns a clear configuration response without an API key', async () => {
  const response = await request(app)
    .post('/api/v1/ai/conversations/507f1f77bcf86cd799439011/messages')
    .set('Authorization', `Bearer ${token}`)
    .send({ content: 'Help me plan my day' });
  assert.equal(response.status, 503);
  assert.equal(response.body.code, 'AI_NOT_CONFIGURED');
});
