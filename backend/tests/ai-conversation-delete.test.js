import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../src/app.js';

const secret = 'lifeos-ai-delete-test-secret-with-at-least-32-characters';
const app = createApp({
  clientOrigin: 'http://localhost:3000',
  accessSecret: secret,
  refreshSecret: 'lifeos-refresh-delete-test-secret-with-at-least-32-characters',
  accessTtl: '15m',
  refreshTtlDays: 30,
  cookieSecure: false,
  aiProvider: 'gemini',
  aiApiKey: 'test-only-placeholder',
  aiModel: 'gemini-3.8-flash'
});
const token = jwt.sign({ sub: '507f1f77bcf86cd799439011' }, secret, { expiresIn: '5m' });

test('conversation deletion requires authentication', async () => {
  const response = await request(app).delete('/api/v1/ai/conversations/507f1f77bcf86cd799439011');
  assert.equal(response.status, 401);
});

test('conversation deletion rejects malformed IDs before database access', async () => {
  const response = await request(app)
    .delete('/api/v1/ai/conversations/not-an-object-id')
    .set('Authorization', `Bearer ${token}`);
  assert.equal(response.status, 400);
  assert.equal(response.body.code, 'INVALID_CONVERSATION_ID');
});
