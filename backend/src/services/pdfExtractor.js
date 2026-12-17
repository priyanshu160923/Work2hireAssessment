import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { AppError } from '../utils/AppError.js';

const MIN_EXTRACTED_CHARS = 30;

/**
 * Normalizes raw PDF text while preserving line breaks and section structure.
 */
export function normalizePdfText(rawText) {
  return (rawText || '')
    .replace(/\r\n?/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Reconstructs readable lines from PDF.js text items using Y-coordinate positioning.
 */
function buildLinesFromTextItems(items) {
  const lines = [];
  let currentLine = [];
  let currentY = null;

  for (const item of items) {
    if (!('str' in item)) continue;
    const text = item.str;
    const y = item.transform?.[5] ?? null;

    if (currentY !== null && y !== null && Math.abs(y - currentY) > 2.5) {
      if (currentLine.length > 0) {
        lines.push(currentLine.join(' ').replace(/\s{2,}/g, ' ').trim());
        currentLine = [];
      }
    }

    if (text.trim().length > 0) {
      currentLine.push(text.trim());
      if (y !== null) currentY = y;
    }

    if (item.hasEOL && currentLine.length > 0) {
      lines.push(currentLine.join(' ').replace(/\s{2,}/g, ' ').trim());
      currentLine = [];
      currentY = null;
    }
  }

  if (currentLine.length > 0) {
    lines.push(currentLine.join(' ').replace(/\s{2,}/g, ' ').trim());
  }

  return lines.filter(Boolean).join('\n');
}

/**
 * Extracts readable text from a PDF buffer using Mozilla PDF.js and rejects
 * encrypted, corrupted, or image-only PDFs.
 */
export async function extractTextFromPdf(buffer) {
  let loadingTask;
  let pdfDocument;

  try {
    loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      useSystemFonts: true,
      verbosity: 0,
    });
    pdfDocument = await loadingTask.promise;

    const pageTexts = [];
    for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber += 1) {
      const page = await pdfDocument.getPage(pageNumber);
      const textContent = await page.getTextContent();
      pageTexts.push(buildLinesFromTextItems(textContent.items || []));
    }

    const text = normalizePdfText(pageTexts.join('\n\n'));

    if (text.length < MIN_EXTRACTED_CHARS) {
      throw new AppError(
        'No readable text was found in this PDF. It may be a scanned image-only PDF. Please export your resume as a text-based PDF.',
        422,
        'NO_TEXT_EXTRACTED'
      );
    }

    return {
      text,
      pageCount: pdfDocument.numPages || 1,
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    const name = (error?.name || '').toLowerCase();
    const message = (error?.message || '').toLowerCase();

    if (name.includes('password') || message.includes('password') || message.includes('encrypted')) {
      throw new AppError(
        'This PDF appears to be password-protected. Please upload an unlocked PDF resume.',
        422,
        'ENCRYPTED_PDF'
      );
    }

    throw new AppError(
      'Unable to read the uploaded PDF. The file may be corrupted or use an unsupported encoding.',
      422,
      'PDF_PARSE_FAILED'
    );
  } finally {
    if (typeof pdfDocument?.cleanup === 'function') {
      await pdfDocument.cleanup().catch(() => {});
    }
    if (typeof loadingTask?.destroy === 'function') {
      await loadingTask.destroy().catch(() => {});
    }
  }
}
