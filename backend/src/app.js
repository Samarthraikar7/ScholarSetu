import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoSanitize from 'express-mongo-sanitize';
import morgan from 'morgan';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import { getEnv } from './config/env.js';
import { authRouter, legacyRouter } from './routes/authRoutes.js';
import adminAuthRouter from './routes/adminAuthRoutes.js';
import adminRouter from './routes/adminRoutes.js';
import profileRouter from './routes/profileRoutes.js';
import scholarshipRouter from './routes/scholarshipRoutes.js';
import schemeRouter from './routes/schemeRoutes.js';
import savedScholarshipRouter from './routes/savedScholarshipRoutes.js';
import eligibilityRouter from './routes/eligibilityRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const frontendDistPath = fileURLToPath(new URL('../../frontend/dist/', import.meta.url));
const frontendIndexPath = fileURLToPath(new URL('../../frontend/dist/index.html', import.meta.url));

export function createApp(env = getEnv()) {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: env.clientUrl, credentials: true }));
  app.use(express.json({ limit: '20kb' }));
  app.use(mongoSanitize());
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    });
  });
  app.use('/api/auth', authRouter);
  app.use('/api/admin', adminAuthRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/profile', profileRouter);
  app.use('/api/scholarships', scholarshipRouter);
  app.use('/api/schemes', schemeRouter);
  app.use('/api/saved', savedScholarshipRouter);
  app.use('/api/eligibility', eligibilityRouter);
  app.use('/api', legacyRouter);

  if (env.nodeEnv === 'production') {
    app.use('/api', notFoundHandler);
    app.use(express.static(frontendDistPath));
    app.get('*', (_req, res, next) => {
      res.sendFile(frontendIndexPath, (error) => {
        if (error) next(error);
      });
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
