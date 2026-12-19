const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const config = require('./config');
const buildRoutes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

function createApp(db) {
  const app = express();
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({
    origin(origin, cb) {
      if (!origin || config.corsOrigins.includes('*') || config.corsOrigins.includes(origin)) return cb(null, true);
      return cb(new Error('Not allowed by CORS'));
    },
    methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
    exposedHeaders: ['Idempotent-Replayed'],
  }));
  app.use(express.json({ limit: '10kb' }));
  app.use('/api', buildRoutes(db));
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
