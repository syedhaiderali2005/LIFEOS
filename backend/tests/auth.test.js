import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';

const app = createApp({
  clientOrigin: 'http://localhost:3000',
  accessSecret: 'test-access-secret-that-is-long-enough-for-tests-123',
  refreshSecret: 'test-refresh-secret-that-is-different-and-long-123',
  accessTtl: '15m',
  refreshTtlDays: 30,
  cookieSecure: false
});

test('refresh endpoint rejects a missing refresh cookie and clears it', async () => {
  const response = await request(app).post('/api/v1/auth/refresh');
  assert.equal(response.status, 401);
  assert.match(response.body.error, /Refresh session is missing or expired/);
  assert.ok(response.headers['set-cookie']?.some((cookie) => cookie.startsWith('lifeos_refresh=;')));
});

test('logout succeeds even when no refresh cookie is present', async () => {
  const response = await request(app).post('/api/v1/auth/logout');
  assert.equal(response.status, 200);
  assert.equal(response.body.ok, true);
});
