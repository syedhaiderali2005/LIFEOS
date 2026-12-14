import express from 'express';
import mongoose from 'mongoose';
import { getConfig } from './src/config/env.js';
import { connectDatabase } from './src/database/connect.js';
import { createApp } from './src/app.js';

const config = getConfig();
const app = express();
const api = createApp(config);

let databaseConnection;

async function ensureDatabase() {
  if (mongoose.connection.readyState === 1) return;

  if (!databaseConnection) {
    databaseConnection = connectDatabase(config.mongoUri).catch((error) => {
      databaseConnection = undefined;
      throw error;
    });
  }

  await databaseConnection;
}

app.use((req, res, next) => {
  if (req.path === '/api/v1/health') return next();

  ensureDatabase()
    .then(() => next())
    .catch((error) => {
      console.error('LifeOS database connection failed:', error.message);
      res.status(503).json({
        error: 'Database temporarily unavailable'
      });
    });
});

app.use(api);

export default app;
