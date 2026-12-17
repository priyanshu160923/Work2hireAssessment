import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'application/x-pdf']);

/**
 * Multer middleware storing uploaded PDFs in memory so no stray files are left on disk.
 */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.maxFileSizeBytes,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    const hasPdfExtension = /\.pdf$/i.test(file.originalname || '');
    const hasPdfMime = ALLOWED_MIME_TYPES.has((file.mimetype || '').toLowerCase());

    if (!hasPdfExtension && !hasPdfMime) {
      return cb(
        new AppError(
          'Unsupported file format. Please upload a valid PDF (.pdf) resume.',
          400,
          'INVALID_FILE_TYPE'
        )
      );
    }

    if (!hasPdfExtension) {
      return cb(
        new AppError(
          'Invalid file extension. Only .pdf files are accepted.',
          400,
          'INVALID_EXTENSION'
        )
      );
    }

    return cb(null, true);
  },
});

/**
 * Wraps multer's single-file handler to convert Multer errors into clean AppErrors.
 */
export function uploadResumeMiddleware(req, res, next) {
  upload.single('resume')(req, res, (err) => {
    if (!err) return next();

    if (err instanceof AppError) {
      return next(err);
    }

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(
          new AppError(
            `File exceeds the maximum allowed size of ${env.maxFileSizeMb} MB.`,
            413,
            'FILE_TOO_LARGE'
          )
        );
      }
      return next(new AppError(`Upload error: ${err.message}`, 400, 'UPLOAD_ERROR'));
    }

    return next(err);
  });
}

/**
 * Verifies the uploaded buffer starts with the standard PDF magic signature (%PDF-).
 * Prevents renamed non-PDF files (e.g. .txt or .png renamed to .pdf) from slipping through.
 */
export function assertValidPdfBuffer(buffer) {
  if (!buffer || buffer.length < 5) {
    throw new AppError('The uploaded PDF file is empty.', 400, 'EMPTY_FILE');
  }

  // Allow optional leading whitespace/BOM before %PDF-
  const headerSlice = buffer.subarray(0, 64).toString('latin1');
  if (!headerSlice.includes('%PDF-')) {
    throw new AppError(
      'Invalid PDF file content. Please upload an authentic, uncorrupted PDF document.',
      400,
      'INVALID_PDF_SIGNATURE'
    );
  }
}
