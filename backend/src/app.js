import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import resumeRoutes from './routes/resumeRoutes.js';
import { AppError } from './utils/AppError.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.clientOrigin,
      methods: ['GET', 'POST', 'OPTIONS'],
    })
  );

  app.use(express.json({ limit: '1mb' }));

  app.use('/api', resumeRoutes);

  app.use((_req, _res, next) => {
    next(new AppError('API route not found.', 404, 'NOT_FOUND'));
  });

  app.use((err, _req, res, _next) => {
    const statusCode = err instanceof AppError ? err.statusCode : 500;
    const code = err instanceof AppError ? err.code : 'INTERNAL_ERROR';
    const message =
      err instanceof AppError
        ? err.message
        : 'An unexpected error occurred while processing your resume.';

    if (statusCode >= 500) {
      console.error('[server error]', err);
    }

    res.status(statusCode).json({
      success: false,
      error: {
        code,
        message,
      },
    });
  });

  return app;
}
