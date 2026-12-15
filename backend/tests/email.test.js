import test from 'node:test';
import assert from 'node:assert/strict';
import { sendLoginOtpEmail } from '../src/services/email.js';

test('OTP email requires both provider credentials', async () => {
  await assert.rejects(
    sendLoginOtpEmail({ apiKey: '', from: '', to: 'user@example.com', code: '123456' }),
    (error) => error.code === 'EMAIL_NOT_CONFIGURED' && error.status === 503
  );
});

test('OTP email sends a verification message through Resend', async () => {
  const originalFetch = globalThis.fetch;
  let requestOptions;
  globalThis.fetch = async (url, options) => {
    requestOptions = { url, options };
    return { ok: true, json: async () => ({ id: 'email_test_id' }) };
  };
  try {
    const result = await sendLoginOtpEmail({
      apiKey: 'test_api_key',
      from: 'LIFEOS <auth@example.com>',
      to: 'user@example.com',
      code: '123456'
    });
    assert.equal(result.id, 'email_test_id');
    assert.equal(requestOptions.url, 'https://api.resend.com/emails');
    assert.equal(requestOptions.options.method, 'POST');
    assert.match(requestOptions.options.body, /123456/);
    assert.equal(requestOptions.options.headers.Authorization, 'Bearer test_api_key');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('OTP email converts provider failures into a safe delivery error', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: false, json: async () => ({ message: 'provider rejected sender' }) });
  try {
    await assert.rejects(
      sendLoginOtpEmail({ apiKey: 'test_api_key', from: 'bad sender', to: 'user@example.com', code: '123456' }),
      (error) => error.code === 'EMAIL_DELIVERY_FAILED' && error.status === 502
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
