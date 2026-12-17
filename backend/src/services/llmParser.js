import { env } from '../config/env.js';

const SYSTEM_PROMPT = `You are a strict resume information extractor.
Extract structured portfolio JSON ONLY from the provided resume text.
CRITICAL RULES:
1. NEVER invent, guess, or hallucinate any detail not explicitly present in the resume text.
2. If a section or field is absent from the resume, return null for strings or [] for arrays.
3. Keep bullet highlights concise and faithful to the original wording.
4. Return ONLY valid JSON matching the exact schema requested.`;

const USER_TEMPLATE = (resumeText, annotationLinks = []) => `Extract the following JSON structure from this resume text:
{
  "name": string | null,
  "headline": string | null,
  "about": string | null,
  "contact": {
    "email": string | null,
    "phone": string | null,
    "location": string | null,
    "links": [{ "label": string, "url": string }]
  },
  "education": [{
    "institution": string | null,
    "degree": string | null,
    "field": string | null,
    "duration": string | null,
    "grade": string | null,
    "highlights": string[]
  }],
  "experience": [{
    "company": string | null,
    "role": string | null,
    "duration": string | null,
    "location": string | null,
    "highlights": string[]
  }],
  "skills": {
    "categories": [{ "name": string, "items": string[] }],
    "all": string[]
  },
  "projects": [{
    "name": string | null,
    "duration": string | null,
    "description": string | null,
    "techStack": string[],
    "liveUrl": string | null,
    "repoUrl": string | null,
    "highlights": string[]
  }],
  "certifications": [{
    "title": string,
    "issuer": string | null,
    "date": string | null,
    "credentialUrl": string | null
  }],
  "achievements": string[]
}

${annotationLinks.length > 0 ? `EMBEDDED PDF HYPERLINKS:\n${annotationLinks.join('\n')}\n\n` : ''}RESUME TEXT:
"""
${resumeText}
"""`;

/**
 * Optional Gemini API parser. Uses native fetch with zero extra SDK dependencies.
 * Activated only when GEMINI_API_KEY is configured in environment variables.
 */
export async function parseWithGemini(resumeText, annotationLinks = []) {
  if (!env.geminiApiKey) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    env.geminiModel
  )}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: USER_TEMPLATE(resumeText, annotationLinks) }] }],
      generationConfig: {
        temperature: 0,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Gemini API returned ${response.status}: ${errText.slice(0, 200)}`);
  }

  const payload = await response.json();
  const rawJsonText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!rawJsonText) {
    throw new Error('Gemini API returned an empty response');
  }

  return JSON.parse(rawJsonText);
}
