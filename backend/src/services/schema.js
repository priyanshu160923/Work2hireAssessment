/**
 * Creates an empty, canonical portfolio profile object.
 * Missing sections remain null or [] so the UI omits them gracefully.
 */
export function createEmptyProfile() {
  return {
    name: null,
    headline: null,
    about: null,
    contact: {
      email: null,
      phone: null,
      location: null,
      links: [],
    },
    education: [],
    experience: [],
    skills: {
      categories: [],
      all: [],
    },
    projects: [],
    certifications: [],
    achievements: [],
  };
}

function cleanString(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.replace(/\s+/g, ' ').trim();
  return trimmed.length > 0 ? trimmed : null;
}

function cleanStringArray(arr) {
  if (!Array.isArray(arr)) return [];
  const seen = new Set();
  const result = [];
  for (const item of arr) {
    const cleaned = cleanString(item);
    if (cleaned && !seen.has(cleaned.toLowerCase())) {
      seen.add(cleaned.toLowerCase());
      result.push(cleaned);
    }
  }
  return result;
}

export function normalizeUrl(rawUrl) {
  const cleaned = cleanString(rawUrl);
  if (!cleaned) return null;

  const withProtocol = /^https?:\/\//i.test(cleaned)
    ? cleaned
    : `https://${cleaned.replace(/^\/+/, '')}`;

  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function inferLinkLabel(url, fallback = 'Website') {
  const lower = url.toLowerCase();
  if (lower.includes('github.com')) return 'GitHub';
  if (lower.includes('linkedin.com')) return 'LinkedIn';
  if (lower.includes('leetcode.com')) return 'LeetCode';
  if (lower.includes('codeforces.com')) return 'Codeforces';
  if (lower.includes('kaggle.com')) return 'Kaggle';
  if (lower.includes('twitter.com') || lower.includes('x.com')) return 'X / Twitter';
  return fallback;
}

/**
 * Sanitizes and normalizes parsed profile data from either parser so downstream
 * consumers receive a predictable, hallucination-free JSON contract.
 */
export function sanitizePortfolioData(raw) {
  const profile = createEmptyProfile();
  if (!raw || typeof raw !== 'object') return profile;

  profile.name = cleanString(raw.name);
  profile.headline = cleanString(raw.headline);
  profile.about = cleanString(raw.about);

  if (raw.contact && typeof raw.contact === 'object') {
    profile.contact.email = cleanString(raw.contact.email);
    profile.contact.phone = cleanString(raw.contact.phone);
    profile.contact.location = cleanString(raw.contact.location);

    const seenUrls = new Set();
    if (Array.isArray(raw.contact.links)) {
      for (const link of raw.contact.links) {
        const url = normalizeUrl(typeof link === 'string' ? link : link?.url);
        if (!url || seenUrls.has(url.toLowerCase())) continue;
        seenUrls.add(url.toLowerCase());
        const label = cleanString(link?.label) || inferLinkLabel(url, 'Portfolio');
        profile.contact.links.push({ label, url });
      }
    }
  }

  if (Array.isArray(raw.education)) {
    profile.education = raw.education
      .map((edu) => ({
        institution: cleanString(edu?.institution),
        degree: cleanString(edu?.degree),
        field: cleanString(edu?.field),
        duration: cleanString(edu?.duration),
        grade: cleanString(edu?.grade),
        highlights: cleanStringArray(edu?.highlights),
      }))
      .filter((edu) => edu.institution || edu.degree || edu.field);
  }

  if (Array.isArray(raw.experience)) {
    profile.experience = raw.experience
      .map((exp) => ({
        company: cleanString(exp?.company),
        role: cleanString(exp?.role),
        duration: cleanString(exp?.duration),
        location: cleanString(exp?.location),
        highlights: cleanStringArray(exp?.highlights),
      }))
      .filter((exp) => exp.company || exp.role || exp.highlights.length > 0);
  }

  if (raw.skills && typeof raw.skills === 'object') {
    const categories = [];
    const allSkillsSet = new Set();

    if (Array.isArray(raw.skills.categories)) {
      for (const cat of raw.skills.categories) {
        const name = cleanString(cat?.name) || 'Technical Skills';
        const items = cleanStringArray(cat?.items);
        if (items.length > 0) {
          categories.push({ name, items });
          items.forEach((skill) => allSkillsSet.add(skill));
        }
      }
    }

    for (const skill of cleanStringArray(raw.skills.all)) {
      allSkillsSet.add(skill);
    }

    const all = Array.from(allSkillsSet);
    if (categories.length === 0 && all.length > 0) {
      categories.push({ name: 'Technical Skills', items: all });
    }

    profile.skills = { categories, all };
  }

  if (Array.isArray(raw.projects)) {
    profile.projects = raw.projects
      .map((proj) => ({
        name: cleanString(proj?.name),
        duration: cleanString(proj?.duration),
        description: cleanString(proj?.description),
        techStack: cleanStringArray(proj?.techStack),
        liveUrl: normalizeUrl(proj?.liveUrl),
        repoUrl: normalizeUrl(proj?.repoUrl),
        highlights: cleanStringArray(proj?.highlights),
      }))
      .filter((proj) => proj.name || proj.description || proj.highlights.length > 0);
  }

  if (Array.isArray(raw.certifications)) {
    profile.certifications = raw.certifications
      .map((cert) => ({
        title: cleanString(typeof cert === 'string' ? cert : cert?.title),
        issuer: cleanString(cert?.issuer),
        date: cleanString(cert?.date),
        credentialUrl: normalizeUrl(cert?.credentialUrl),
      }))
      .filter((cert) => cert.title);
  }

  profile.achievements = cleanStringArray(raw.achievements);

  return profile;
}
