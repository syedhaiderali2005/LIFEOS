import test from 'node:test';
import assert from 'node:assert/strict';
import { getConfig } from '../src/config/env.js';

test('legacy Gemini endpoint and AQ-format key auto-select native Gemini provider', () => {
  const names = ['MONGODB_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'AI_PROVIDER', 'AI_BASE_URL', 'AI_API_KEY', 'AI_MODEL'];
  const previous = Object.fromEntries(names.map((name) => [name, process.env[name]]));
  try {
    process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/lifeos-test';
    process.env.JWT_ACCESS_SECRET = 'test-access-secret-with-more-than-32-characters';
    process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-with-more-than-32-characters';
    process.env.AI_PROVIDER = 'openai';
    process.env.AI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/openai/';
    process.env.AI_API_KEY = 'AQ.test-key-placeholder-only';
    process.env.AI_MODEL = 'gemini-3.8-flash';
    const config = getConfig();
    assert.equal(config.aiProvider, 'gemini');
    assert.equal(config.aiModel, 'gemini-3.8-flash');
  } finally {
    for (const name of names) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
  }
});
