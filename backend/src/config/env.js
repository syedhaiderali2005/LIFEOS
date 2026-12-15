import 'dotenv/config';

export function getConfig() {
  const required = ['MONGODB_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`Missing environment variables: ${missing.join(', ')}. Copy backend/.env.example to backend/.env and configure them.`);
  }
  if (process.env.JWT_ACCESS_SECRET.length < 32 || process.env.JWT_REFRESH_SECRET.length < 32) {
    throw new Error('JWT secrets must each be at least 32 characters.');
  }
  if (process.env.JWT_ACCESS_SECRET === process.env.JWT_REFRESH_SECRET) {
    throw new Error('JWT secrets must be different.');
  }

  const nodeEnv = process.env.NODE_ENV || 'development';
  const requestedProvider = (process.env.AI_PROVIDER || 'openai').trim().toLowerCase();
  const configuredBaseUrl = (process.env.AI_BASE_URL || '').trim().replace(/\/+$/, '');
  const aiApiKey = process.env.AI_API_KEY || '';
  const configuredModel = (process.env.AI_MODEL || '').trim();
  // Backward compatibility: existing installations may have AI_PROVIDER=openai
  // while AI_BASE_URL points to Google's OpenAI-compatible endpoint. Use native
  // Gemini requests so AQ-format Studio keys are sent with x-goog-api-key.
  const pointsToGemini = /generativelanguage\.googleapis\.com/i.test(configuredBaseUrl);
  const isGeminiStudioKey = /^AQ\./.test(aiApiKey);
  const isGeminiModel = /^gemini-/i.test(configuredModel);
  const aiProvider = requestedProvider === 'gemini' || pointsToGemini || isGeminiStudioKey || isGeminiModel ? 'gemini' : requestedProvider;
  if (!['openai', 'gemini'].includes(aiProvider)) {
    throw new Error('AI_PROVIDER must be either gemini or openai.');
  }

  return {
    port: Number(process.env.PORT || 5000),
    mongoUri: process.env.MONGODB_URI,
    clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:3000',
    resendApiKey: process.env.RESEND_API_KEY || '',
    emailFrom: process.env.EMAIL_FROM || '',
    accessSecret: process.env.JWT_ACCESS_SECRET,
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    accessTtl: process.env.ACCESS_TOKEN_TTL || '15m',
    refreshTtlDays: 30,
    cookieSecure: nodeEnv === 'production' || process.env.COOKIE_SECURE === 'true',
    nodeEnv,
    aiProvider,
    aiApiKey,
    aiModel: configuredModel || (aiProvider === 'gemini' ? 'gemini-3.8-flash' : 'gpt-4o-mini'),
    aiBaseUrl: configuredBaseUrl || (aiProvider === 'gemini'
      ? 'https://generativelanguage.googleapis.com/v1beta'
      : 'https://api.openai.com/v1'),
    aiTimeoutMs: Math.min(90000, Math.max(8000, Number(process.env.AI_TIMEOUT_MS || 55000)))
  };
}
