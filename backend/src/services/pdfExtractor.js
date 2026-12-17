import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { AppError } from '../utils/AppError.js';

const MIN_EXTRACTED_CHARS = 30;
const BULLET_START_RE = /^[•●▪◦\-*–—>]/;
const DATE_HINT_RE =
  /(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{4}|(?:19|20)\d{2})/i;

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
 * Merges wrapped bullet continuation lines (including hyphenated word breaks like
 * "manage-" + "ment.") back onto their parent bullet line so downstream parsers
 * never mistake wrapped sentence fragments for new project or job titles.
 */
export function mergeWrappedBulletLines(rawText) {
  const lines = normalizePdfText(rawText).split('\n');
  const merged = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      merged.push('');
      continue;
    }

    const prevIndex = merged.length - 1;
    const prev = prevIndex >= 0 ? merged[prevIndex] : '';

    const prevIsBullet = Boolean(prev) && BULLET_START_RE.test(prev);
    const currIsBullet = BULLET_START_RE.test(line);

    if (prevIsBullet && !currIsBullet) {
      const endsWithHyphen = /[A-Za-z]-$/.test(prev);
      const startsLowerOrPunct = /^[a-z,.;:)\]]/.test(line);
      const prevEndedCleanly = /[.!?:)]$/.test(prev);
      const looksLikeNewHeader =
        DATE_HINT_RE.test(line) ||
        /\|/.test(line) ||
        /:/.test(line) ||
        /^(?:https?:\/\/|www\.)/i.test(line) ||
        /^[A-Z][A-Za-z0-9\s&/+-]{1,40}$/.test(line);

      if (endsWithHyphen && startsLowerOrPunct) {
        // Rejoin hyphenated word wrap cleanly: "deploy-" + "ment." -> "deployment."
        merged[prevIndex] = `${prev.slice(0, -1)}${line}`;
        continue;
      }

      if (startsLowerOrPunct || (!prevEndedCleanly && !looksLikeNewHeader)) {
        merged[prevIndex] = `${prev} ${line}`;
        continue;
      }
    }

    merged.push(line);
  }

  return merged.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Reconstructs readable lines from PDF.js text items by grouping items into
 * horizontal Y-bands and sorting left-to-right within each band.
 */
function buildLinesFromTextItems(items) {
  const positioned = [];

  for (const item of items) {
    if (!('str' in item)) continue;
    const text = item.str;
    if (!text || !text.trim()) continue;
    const x = item.transform?.[4] ?? 0;
    const y = item.transform?.[5] ?? 0;
    const width = item.width ?? 0;
    positioned.push({ text, x, y, width });
  }

  if (positioned.length === 0) return '';

  // Sort top-to-bottom (higher PDF Y is higher on the page), then left-to-right
  positioned.sort((a, b) => {
    if (Math.abs(b.y - a.y) > 2.8) return b.y - a.y;
    return a.x - b.x;
  });

  const bands = [];
  for (const item of positioned) {
    const lastBand = bands[bands.length - 1];
    if (!lastBand || Math.abs(lastBand.y - item.y) > 2.8) {
      bands.push({ y: item.y, items: [item] });
    } else {
      lastBand.items.push(item);
    }
  }

  const lines = bands.map((band) => {
    band.items.sort((a, b) => a.x - b.x);
    let line = '';
    let prevEndX = null;

    for (const part of band.items) {
      const chunk = part.text.trim();
      if (!chunk) continue;

      if (!line) {
        line = chunk;
      } else {
        const gap = prevEndX !== null ? part.x - prevEndX : 2;
        const needsSpace =
          gap > 1.2 ||
          (!/[(\[\-/]$/.test(line) && !/^[,.;:!?)\]]/.test(chunk));
        line += needsSpace ? ` ${chunk}` : chunk;
      }
      prevEndX = part.x + part.width;
    }

    return line.replace(/\s{2,}/g, ' ').trim();
  });

  return lines.filter(Boolean).join('\n');
}

/**
 * Extracts clickable hyperlink URLs stored in PDF link annotations (e.g. Overleaf "Link" anchors).
 */
async function extractAnnotationLinks(page) {
  try {
    const annotations = await page.getAnnotations();
    const urls = [];
    for (const annot of annotations || []) {
      if (annot?.subtype === 'Link' && typeof annot.url === 'string' && /^https?:\/\//i.test(annot.url)) {
        urls.push(annot.url.trim());
      }
    }
    return urls;
  } catch {
    return [];
  }
}

/**
 * Extracts readable text and embedded hyperlink annotations from a PDF buffer
 * using Mozilla PDF.js, rejecting encrypted, corrupted, or image-only PDFs.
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
    const annotationUrls = new Set();

    for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber += 1) {
      const page = await pdfDocument.getPage(pageNumber);
      const textContent = await page.getTextContent();
      pageTexts.push(buildLinesFromTextItems(textContent.items || []));

      const pageUrls = await extractAnnotationLinks(page);
      pageUrls.forEach((url) => annotationUrls.add(url));
    }

    const text = mergeWrappedBulletLines(pageTexts.join('\n\n'));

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
      annotationLinks: Array.from(annotationUrls),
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
