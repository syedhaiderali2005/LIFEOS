import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import User from '../src/models/User.js';
import { createApp } from '../src/app.js';

test('password login sends an email OTP and OTP verification creates a session', async () => {
  const originalFindOne = User.findOne;
  const originalFetch = globalThis.fetch;
  const passwordHash = await bcrypt.hash('CorrectHorse9!', 4);
  let deliveredCode = '';
  const fakeUser = {
    id: '507f1f77bcf86cd799439011',
    name: 'Test User',
    email: 'otp-user@example.com',
    timezone: 'Asia/Karachi',
    language: 'en',
    passwordHash,
    refreshSessions: [],
    async save() { return this; }
  };

  User.findOne = () => ({
    select: async () => fakeUser
  });
  globalThis.fetch = async (_url, options) => {
    const payload = JSON.parse(options.body);
    const match = payload.text.match(/code is (\d{6})/);
    deliveredCode = match?.[1] || '';
    return { ok: true, json: async () => ({ id: 'resend_test' }) };
  };

  const app = createApp({
    clientOrigin: 'http://localhost:3000',
    accessSecret: 'test-access-secret-that-is-long-enough-for-tests-123',
    refreshSecret: 'test-refresh-secret-that-is-different-and-long-123',
    accessTtl: '15m',
    refreshTtlDays: 30,
    cookieSecure: false,
    resendApiKey: 'test_resend_key',
    emailFrom: 'LIFEOS <auth@example.com>'
  });

  try {
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: fakeUser.email, password: 'CorrectHorse9!' });
    assert.equal(login.status, 202);
    assert.equal(login.body.otpRequired, true);
    assert.equal(typeof deliveredCode, 'string');
    assert.match(deliveredCode, /^\d{6}$/);
    assert.equal(login.body.token, undefined);

    const wrongCode = await request(app)
      .post('/api/v1/auth/login/verify-otp')
      .send({ email: fakeUser.email, otp: deliveredCode === '000000' ? '000001' : '000000' });
    assert.equal(wrongCode.status, 401);
    assert.match(wrongCode.body.error, /attempts remaining/);

    const verified = await request(app)
      .post('/api/v1/auth/login/verify-otp')
      .send({ email: fakeUser.email, otp: deliveredCode });
    assert.equal(verified.status, 200);
    assert.ok(verified.body.token);
    assert.equal(verified.body.user.email, fakeUser.email);
    assert.ok(verified.headers['set-cookie']?.some((cookie) => cookie.startsWith('lifeos_refresh=')));
    assert.equal(fakeUser.loginOtpHash, undefined);
  } finally {
    User.findOne = originalFindOne;
    globalThis.fetch = originalFetch;
  }
});
