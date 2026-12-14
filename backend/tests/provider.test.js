import test from 'node:test';
import assert from 'node:assert/strict';
import { generateAssistantResponse } from '../src/services/ai/provider.js';

const geminiConfig = {
  aiProvider: 'gemini',
  aiApiKey: 'test-aq-key-that-is-never-real',
  aiModel: 'gemini-3.8-flash',
  aiTimeoutMs: 8000
};

function successfulGeminiResponse(message = 'Hello from Gemini') {
  return new Response(JSON.stringify({
    candidates: [{ content: { parts: [{ text: JSON.stringify({ message, insights: [], proposals: [] }) }] } }]
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

test('Gemini uses native generateContent endpoint and x-goog-api-key header', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(String(url), 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent');
    assert.equal(options.headers['x-goog-api-key'], geminiConfig.aiApiKey);
    assert.equal(options.headers.Authorization, undefined);
    const body = JSON.parse(options.body);
    assert.equal(body.contents[0].role, 'user');
    assert.equal(body.contents[1].role, 'model');
    assert.equal(body.generationConfig.responseMimeType, 'application/json');
    return successfulGeminiResponse();
  });

  const result = await generateAssistantResponse({
    config: geminiConfig,
    messages: [{ role: 'user', content: 'Say hello' }, { role: 'assistant', content: 'Previous answer' }],
    context: []
  });
  assert.equal(result.message, 'Hello from Gemini');
});

test('Gemini quota errors return a clear retryable code', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({
    error: { message: 'Resource exhausted', status: 'RESOURCE_EXHAUSTED' }
  }), { status: 429, headers: { 'Content-Type': 'application/json', 'Retry-After': '30' } }));

  await assert.rejects(
    generateAssistantResponse({ config: geminiConfig, messages: [{ role: 'user', content: 'Hello' }], context: [] }),
    (error) => error.code === 'AI_RATE_LIMITED' && error.status === 429 && /quota|rate limit/i.test(error.message)
  );
});

test('Gemini network failures are converted into a safe actionable error', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('socket hang up'); });
  await assert.rejects(
    generateAssistantResponse({ config: geminiConfig, messages: [{ role: 'user', content: 'Hello' }], context: [] }),
    (error) => error.code === 'AI_NETWORK_ERROR' && error.status === 502 && !/test-aq-key/.test(error.message)
  );
});
