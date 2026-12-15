import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import User from '../models/User.js';
import { sendLoginOtpEmail } from '../services/email.js';
import { requireAuth } from '../middleware/auth.js';

const r = Router();
const COOKIE_NAME = 'lifeos_refresh';
const credentials = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128)
});

function cookieOptions(config) {
  return {
    httpOnly: true,
    secure: Boolean(config.cookieSecure),
    sameSite: 'lax',
    path: '/api/v1/auth',
    maxAge: (config.refreshTtlDays || 30) * 24 * 60 * 60 * 1000
  };
}

function readCookie(req, name) {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    if (part.slice(0, index).trim() === name) {
      try { return decodeURIComponent(part.slice(index + 1).trim()); }
      catch { return null; }
    }
  }
  return null;
}

function hashRefreshToken(token, secret) {
  return createHmac('sha256', secret).update(token).digest('hex');
}

function clearRefreshCookie(res, config) {
  const options = cookieOptions(config);
  delete options.maxAge;
  res.clearCookie(COOKIE_NAME, options);
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    timezone: user.timezone,
    language: user.language
  };
}

function hashOtp(code, secret) {
  return createHmac('sha256', secret).update(`lifeos-login-otp:${code}`).digest('hex');
}

function clearLoginOtp(user) {
  user.loginOtpHash = undefined;
  user.loginOtpExpiresAt = undefined;
  user.loginOtpAttempts = 0;
  user.loginOtpSentAt = undefined;
}

async function createAndSendLoginOtp(user, config) {
  const code = String(randomInt(0, 1000000)).padStart(6, '0');
  user.loginOtpHash = hashOtp(code, config.refreshSecret);
  user.loginOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
  user.loginOtpAttempts = 0;
  user.loginOtpSentAt = new Date();
  await user.save();
  try {
    await sendLoginOtpEmail({
      apiKey: config.resendApiKey,
      from: config.emailFrom,
      to: user.email,
      code,
      expiresMinutes: 10
    });
  } catch (error) {
    clearLoginOtp(user);
    await user.save().catch(() => {});
    throw error;
  }
}

async function issueSession(user, req, res) {
  const config = req.app.locals.config;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + (config.refreshTtlDays || 30) * 86400000);
  const rawRefreshToken = randomBytes(48).toString('base64url');
  const tokenHash = hashRefreshToken(rawRefreshToken, config.refreshSecret);

  const sessions = (user.refreshSessions || []).filter((session) => new Date(session.expiresAt) > now);
  sessions.push({
    tokenHash,
    expiresAt,
    createdAt: now,
    lastUsedAt: now,
    userAgent: String(req.get('user-agent') || '').slice(0, 300),
    ip: String(req.ip || '').slice(0, 100)
  });
  user.refreshSessions = sessions.slice(-5);
  await user.save();

  res.cookie(COOKIE_NAME, rawRefreshToken, cookieOptions(config));
  const token = jwt.sign({ sub: user.id }, config.accessSecret, { expiresIn: config.accessTtl || '15m' });
  return { token, user: publicUser(user) };
}

r.post('/register', async (req, res, next) => {
  try {
    const parsed = credentials.extend({ name: z.string().trim().min(2).max(100) }).safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Enter a valid name, email and password (8+ characters).' });
    }
    const { name, email, password } = parsed.data;
    const normalizedEmail = email.toLowerCase();
    if (await User.exists({ email: normalizedEmail })) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const user = await User.create({
      name,
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(password, 12),
      refreshSessions: []
    });
    return res.status(201).json(await issueSession(user, req, res));
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'An account with this email already exists.' });
    return next(error);
  }
});

r.post('/login', async (req, res, next) => {
  try {
    const parsed = credentials.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Enter a valid email and password.' });

    const user = await User.findOne({ email: parsed.data.email.toLowerCase() })
      .select('+passwordHash +refreshSessions +loginOtpHash +loginOtpExpiresAt +loginOtpAttempts +loginOtpSentAt');
    if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      return res.status(401).json({ error: 'Incorrect email or password.' });
    }

    await createAndSendLoginOtp(user, req.app.locals.config);
    return res.status(202).json({
      otpRequired: true,
      email: user.email,
      expiresIn: 600,
      message: 'A verification code has been sent to your email.'
    });
  } catch (error) {
    return next(error);
  }
});

r.post('/login/verify-otp', async (req, res, next) => {
  try {
    const parsed = z.object({
      email: z.string().trim().email().max(254),
      otp: z.string().regex(/^\d{6}$/)
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Enter the six-digit verification code.' });

    const user = await User.findOne({ email: parsed.data.email.toLowerCase() })
      .select('+refreshSessions +loginOtpHash +loginOtpExpiresAt +loginOtpAttempts');
    if (!user || !user.loginOtpHash || !user.loginOtpExpiresAt) {
      return res.status(401).json({ error: 'Verification code is invalid or expired. Sign in again.' });
    }
    if (new Date(user.loginOtpExpiresAt).getTime() <= Date.now()) {
      clearLoginOtp(user);
      await user.save();
      return res.status(401).json({ error: 'Verification code expired. Sign in again to receive a new code.' });
    }

    const expected = Buffer.from(user.loginOtpHash, 'hex');
    const supplied = Buffer.from(hashOtp(parsed.data.otp, req.app.locals.config.refreshSecret), 'hex');
    const valid = expected.length === supplied.length && timingSafeEqual(expected, supplied);
    if (!valid) {
      const attempts = (user.loginOtpAttempts || 0) + 1;
      user.loginOtpAttempts = attempts;
      if (attempts >= 5) clearLoginOtp(user);
      await user.save();
      return res.status(401).json({
        error: attempts >= 5
          ? 'Too many incorrect codes. Sign in again to request a new code.'
          : `Incorrect verification code. ${5 - attempts} attempts remaining.`
      });
    }

    clearLoginOtp(user);
    await user.save();
    return res.json(await issueSession(user, req, res));
  } catch (error) {
    return next(error);
  }
});

r.post('/login/resend-otp', async (req, res, next) => {
  try {
    const parsed = credentials.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Enter your email and password to resend the code.' });

    const user = await User.findOne({ email: parsed.data.email.toLowerCase() })
      .select('+passwordHash +loginOtpHash +loginOtpExpiresAt +loginOtpAttempts +loginOtpSentAt');
    if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      return res.status(401).json({ error: 'Unable to verify sign-in details.' });
    }
    const sentAt = user.loginOtpSentAt ? new Date(user.loginOtpSentAt).getTime() : 0;
    const waitMs = 60 * 1000 - (Date.now() - sentAt);
    if (waitMs > 0) {
      return res.status(429).json({ error: `Please wait ${Math.ceil(waitMs / 1000)} seconds before requesting another code.` });
    }

    await createAndSendLoginOtp(user, req.app.locals.config);
    return res.status(202).json({ otpRequired: true, email: user.email, expiresIn: 600, message: 'A new verification code has been sent.' });
  } catch (error) {
    return next(error);
  }
});

r.post('/refresh', async (req, res, next) => {
  try {
    const config = req.app.locals.config;
    const oldToken = readCookie(req, COOKIE_NAME);
    if (!oldToken || !config.refreshSecret) {
      clearRefreshCookie(res, config);
      return res.status(401).json({ error: 'Refresh session is missing or expired. Please sign in again.' });
    }

    const now = new Date();
    const oldHash = hashRefreshToken(oldToken, config.refreshSecret);
    const newRawToken = randomBytes(48).toString('base64url');
    const newHash = hashRefreshToken(newRawToken, config.refreshSecret);
    const expiresAt = new Date(now.getTime() + (config.refreshTtlDays || 30) * 86400000);

    // The matching session is replaced atomically: only one concurrent refresh can win.
    const user = await User.findOneAndUpdate(
      { refreshSessions: { $elemMatch: { tokenHash: oldHash, expiresAt: { $gt: now } } } },
      {
        $set: {
          'refreshSessions.$.tokenHash': newHash,
          'refreshSessions.$.expiresAt': expiresAt,
          'refreshSessions.$.lastUsedAt': now,
          'refreshSessions.$.userAgent': String(req.get('user-agent') || '').slice(0, 300),
          'refreshSessions.$.ip': String(req.ip || '').slice(0, 100)
        }
      },
      { new: true, runValidators: true }
    ).select('name email timezone language');

    if (!user) {
      clearRefreshCookie(res, config);
      return res.status(401).json({ error: 'Refresh session is invalid or expired. Please sign in again.' });
    }

    res.cookie(COOKIE_NAME, newRawToken, cookieOptions(config));
    const token = jwt.sign({ sub: user.id }, config.accessSecret, { expiresIn: config.accessTtl || '15m' });
    return res.json({ token, user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
});

r.post('/logout', async (req, res, next) => {
  try {
    const config = req.app.locals.config;
    const rawToken = readCookie(req, COOKIE_NAME);
    if (rawToken && config.refreshSecret) {
      const tokenHash = hashRefreshToken(rawToken, config.refreshSecret);
      await User.updateOne({ 'refreshSessions.tokenHash': tokenHash }, {
        $pull: { refreshSessions: { tokenHash } }
      });
    }
    clearRefreshCookie(res, config);
    return res.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

r.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).select('name email timezone language');
    if (!user) return res.status(401).json({ error: 'Account not found' });
    return res.json({ user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
});

export default r;
