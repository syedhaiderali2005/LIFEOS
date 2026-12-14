import mongoose from 'mongoose';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.js';
import resourceRoutes from './routes/resources.js';
import phase5Routes from './routes/phase5.js';
import aiRoutes from './routes/ai.js';
import intelligenceRoutes from './routes/intelligence.js';
import growthRoutes from './routes/growth.js';

export function createApp(config) {
  const app = express();
  app.locals.config = config;
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: config.clientOrigin, credentials: false }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/v1/health/ready', (req, res) => {
    const ready = mongoose.connection.readyState === 1;
    res.status(ready ? 200 : 503).json({
      status: ready ? 'ready' : 'not_ready',
      service: 'lifeos-api',
      database: ready ? 'connected' : 'disconnected'
    });
  });

  app.get('/api/v1/health', (req, res) => res.json({ status: 'ok', service: 'lifeos-api' }));
  app.use('/api/v1/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 50, standardHeaders: true, legacyHeaders: false }), authRoutes);
  app.use('/api/v1/resources', resourceRoutes);
  app.use('/api/v1/phase5', rateLimit({ windowMs: 60 * 1000, limit: 120, standardHeaders: true, legacyHeaders: false }), phase5Routes);
  app.use('/api/v1/growth', rateLimit({ windowMs: 60 * 1000, limit: 120, standardHeaders: true, legacyHeaders: false }), growthRoutes);
  app.use('/api/v1/intelligence', rateLimit({ windowMs: 60 * 1000, limit: 60, standardHeaders: true, legacyHeaders: false }), intelligenceRoutes);
  app.use('/api/v1/ai', rateLimit({ windowMs: 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false }), aiRoutes);

  app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
  app.use((err, req, res, next) => {
    console.error(err);
    if (err.code === 11000) return res.status(409).json({ error: 'A record with this value already exists.' });
    const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 600 ? err.status : 500;
    res.status(status).json({
      error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message || 'Internal server error',
      ...(err.code ? { code: err.code } : {})
    });
  });
  return app;
}

