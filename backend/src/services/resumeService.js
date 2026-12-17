import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { extractTextFromPdf } from './pdfExtractor.js';
import { parseWithHeuristics } from './heuristicParser.js';
import { parseWithGemini } from './llmParser.js';
import { sanitizePortfolioData } from './schema.js';

function hasMeaningfulProfileContent(profile) {
  return Boolean(
    profile.name ||
      profile.about ||
      profile.education.length > 0 ||
      profile.experience.length > 0 ||
      profile.skills.all.length > 0 ||
      profile.projects.length > 0 ||
      profile.certifications.length > 0 ||
      profile.achievements.length > 0
  );
}

/**
 * Orchestrates PDF text extraction, structured parsing (Gemini when configured,
 * otherwise deterministic heuristic parser with automatic fallback), and sanitization.
 */
export async function processResumePdf(buffer) {
  const { text, pageCount, annotationLinks } = await extractTextFromPdf(buffer);

  let rawProfile;
  let parserUsed = 'heuristic';
  let fallbackReason = null;

  if (env.geminiApiKey) {
    try {
      rawProfile = await parseWithGemini(text, annotationLinks);
      parserUsed = 'gemini';
    } catch (error) {
      fallbackReason = error?.message || 'LLM extraction failed';
      console.warn(`[resumeService] Falling back to heuristic parser: ${fallbackReason}`);
      rawProfile = parseWithHeuristics(text, annotationLinks);
      parserUsed = 'heuristic';
    }
  } else {
    rawProfile = parseWithHeuristics(text, annotationLinks);
  }

  const profile = sanitizePortfolioData(rawProfile);

  if (!hasMeaningfulProfileContent(profile)) {
    throw new AppError(
      'We could not identify structured resume sections in this PDF. Please verify the document is a standard resume.',
      422,
      'UNRECOGNIZED_RESUME_STRUCTURE'
    );
  }

  return {
    profile,
    meta: {
      parserUsed,
      pageCount,
      extractedCharacters: text.length,
      ...(fallbackReason ? { fallbackReason } : {}),
    },
  };
}
