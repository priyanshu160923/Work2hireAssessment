import fs from 'node:fs/promises';
import path from 'node:path';
import { Router } from 'express';
import { env } from '../config/env.js';
import { assertValidPdfBuffer, uploadResumeMiddleware } from '../middleware/upload.js';
import { processResumePdf } from '../services/resumeService.js';
import { AppError } from '../utils/AppError.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    llmEnabled: Boolean(env.geminiApiKey),
    maxFileSizeMb: env.maxFileSizeMb,
  });
});

router.get('/sample-resume', async (_req, res, next) => {
  try {
    const samplePath = path.join(env.rootDir, 'samples', 'sample-resume-alex-sharma.pdf');
    const fileBuffer = await fs.readFile(samplePath);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="sample-resume-alex-sharma.pdf"');
    res.send(fileBuffer);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return next(new AppError('Sample resume file was not found.', 404, 'SAMPLE_NOT_FOUND'));
    }
    return next(error);
  }
});

router.post('/parse-resume', uploadResumeMiddleware, async (req, res, next) => {
  try {
    if (!req.file) {
      throw new AppError(
        'No resume file was uploaded. Please select a PDF file.',
        400,
        'FILE_REQUIRED'
      );
    }

    assertValidPdfBuffer(req.file.buffer);
    const result = await processResumePdf(req.file.buffer);

    res.json({
      success: true,
      fileName: req.file.originalname,
      data: result.profile,
      meta: result.meta,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
