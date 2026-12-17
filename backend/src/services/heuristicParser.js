import { mergeWrappedBulletLines } from './pdfExtractor.js';
import { createEmptyProfile, inferLinkLabel, normalizeUrl } from './schema.js';

const BULLET_PREFIX_RE = /^[•●▪◦\-*–—>]+\s*/;
const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}/;
const URL_RE = /(?:https?:\/\/|www\.)[^\s|,;)>]+|(?:github\.com|linkedin\.com|leetcode\.com|codeforces\.com|kaggle\.com)\/[^\s|,;)>]+/gi;

const DATE_RANGE_RE =
  /(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{4}|(?:19|20)\d{2})\s*(?:[-–—to]+)\s*(?:present|current|ongoing|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{4}|(?:19|20)\d{2})/i;
const SINGLE_YEAR_OR_MONTH_RE =
  /(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{4}|(?:19|20)\d{2})/i;
const TRAILING_PROJECT_DATE_RE =
  /\b((?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{4})(?:\s*[-–—to]+\s*(?:present|current|ongoing|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{4}))?|(?:19|20)\d{2}\s*[-–—to]+\s*(?:present|current|ongoing|(?:19|20)\d{2}))$/i;
const ACTION_VERB_START_RE =
  /^(?:developed|built|implemented|designed|created|added|integrated|deployed|engineered|led|managed|optimized|architected|automated|collaborated|resolved|improved|reduced|increased|launched|maintained|configured|tested|wrote)\b/i;

const SECTION_PATTERNS = [
  { key: 'about', patterns: ['about me', 'about', 'professional summary', 'summary', 'profile', 'career objective', 'objective'] },
  { key: 'experience', patterns: ['work experience', 'professional experience', 'experience & internships', 'experience and internships', 'internships & experience', 'experience', 'internships', 'employment history', 'work history'] },
  { key: 'education', patterns: ['education', 'academic background', 'academic qualifications', 'academics', 'qualifications'] },
  { key: 'skills', patterns: ['technical & professional skills', 'technical and professional skills', 'technical skills', 'skills & tools', 'skills and tools', 'core competencies', 'tech stack', 'technologies', 'skills'] },
  { key: 'projects', patterns: ['featured projects', 'personal projects', 'academic projects', 'key projects', 'projects'] },
  { key: 'certifications_achievements', patterns: ['certifications & achievements', 'certifications and achievements', 'awards & certifications', 'licenses & certifications'] },
  { key: 'certifications', patterns: ['certifications', 'certificates', 'courses & certifications', 'licenses'] },
  { key: 'achievements', patterns: ['achievements', 'honors & awards', 'honors and awards', 'awards', 'accomplishments', 'extracurricular activities'] },
];

function stripBullet(line) {
  return line.replace(BULLET_PREFIX_RE, '').trim();
}

function isBullet(line) {
  return BULLET_PREFIX_RE.test(line.trim());
}

function matchSectionHeading(line) {
  const cleaned = line
    .trim()
    .replace(/^[\d.\s•\-–—|]+/, '')
    .replace(/[:\-–—|]+$/, '')
    .trim()
    .toLowerCase();

  if (!cleaned || cleaned.length > 55) return null;

  for (const group of SECTION_PATTERNS) {
    if (group.patterns.includes(cleaned)) {
      return group.key;
    }
  }
  return null;
}

function splitIntoSections(text) {
  const lines = text.split('\n');
  const headerLines = [];
  const sections = {};
  let currentSection = null;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    const detected = trimmed ? matchSectionHeading(trimmed) : null;

    if (detected) {
      currentSection = detected;
      if (!sections[currentSection]) sections[currentSection] = [];
      continue;
    }

    if (!currentSection) {
      if (trimmed) headerLines.push(trimmed);
    } else {
      sections[currentSection].push(rawLine);
    }
  }

  return { headerLines, sections };
}

function extractContactAndHeader(headerLines, fullText, annotationLinks = []) {
  const contact = {
    email: null,
    phone: null,
    location: null,
    links: [],
  };

  const headerText = headerLines.join('\n');
  const emailMatch = headerText.match(EMAIL_RE) || fullText.match(EMAIL_RE);
  if (emailMatch) contact.email = emailMatch[0];

  const phoneCandidates = (headerText + '\n' + fullText).match(new RegExp(PHONE_RE.source, 'g')) || [];
  for (const candidate of phoneCandidates) {
    const digits = candidate.replace(/\D/g, '');
    if (digits.length >= 10 && digits.length <= 15 && !DATE_RANGE_RE.test(candidate)) {
      contact.phone = candidate.trim();
      break;
    }
  }

  const urlMatches = [...(headerText.match(URL_RE) || [])];
  for (const url of annotationLinks) {
    // Include profile-level annotation links (e.g. GitHub/LinkedIn/LeetCode) from PDF hyperlinks
    const lower = url.toLowerCase();
    const isProfileLink =
      /(?:linkedin\.com\/in\/|leetcode\.com\/|codeforces\.com\/|kaggle\.com\/)/.test(lower) ||
      /^https?:\/\/(?:www\.)?github\.com\/[^/]+\/?$/.test(lower);
    if (isProfileLink) {
      urlMatches.push(url);
    }
  }

  const seenUrls = new Set();
  for (const rawUrl of urlMatches) {
    const normalized = normalizeUrl(rawUrl.replace(/[.,;)]+$/, ''));
    if (normalized && !seenUrls.has(normalized.toLowerCase())) {
      seenUrls.add(normalized.toLowerCase());
      contact.links.push({
        label: inferLinkLabel(normalized, 'Portfolio'),
        url: normalized,
      });
    }
  }

  let name = null;
  let headline = null;

  for (const line of headerLines) {
    const cleaned = stripBullet(line);
    const hasContactInfo =
      EMAIL_RE.test(cleaned) ||
      URL_RE.test(cleaned) ||
      /\d{5,}/.test(cleaned);

    if (!name && !hasContactInfo && cleaned.length >= 2 && cleaned.length <= 60) {
      name = cleaned;
      continue;
    }

    if (name && !headline && !hasContactInfo && cleaned.length >= 3 && cleaned.length <= 110) {
      // Avoid mistaking a pure "City, Country" line for a headline
      if (/^[A-Za-z\s]+,\s*[A-Za-z\s]+$/.test(cleaned) && cleaned.split(' ').length <= 4) {
        contact.location = contact.location || cleaned;
      } else {
        headline = cleaned;
      }
      continue;
    }

    // Look for location inside pipe/bullet-separated contact lines
    const segments = cleaned.split(/[|•·]/).map((s) => s.trim());
    for (const seg of segments) {
      if (
        !contact.location &&
        seg &&
        !EMAIL_RE.test(seg) &&
        !URL_RE.test(seg) &&
        !/\d{6,}/.test(seg) &&
        /^[A-Za-z.\s]+,\s*[A-Za-z.\s]+$/.test(seg) &&
        seg.length <= 50
      ) {
        contact.location = seg;
      }
    }
  }

  return { name, headline, contact };
}

function parseAboutSection(lines = []) {
  const cleaned = lines
    .map((l) => l.trim())
    .filter(Boolean)
    .map(stripBullet);
  return cleaned.length > 0 ? cleaned.join(' ') : null;
}

function splitSkillItems(itemsText) {
  const items = [];
  let current = '';
  let parenDepth = 0;

  for (const ch of itemsText) {
    if (ch === '(') parenDepth += 1;
    else if (ch === ')' && parenDepth > 0) parenDepth -= 1;

    if (parenDepth === 0 && /[,|•·]/.test(ch)) {
      const trimmed = current.trim();
      if (trimmed.length > 0 && trimmed.length <= 45) items.push(trimmed);
      current = '';
    } else {
      current += ch;
    }
  }

  const last = current.trim();
  if (last.length > 0 && last.length <= 45) items.push(last);
  return items;
}

function parseSkillsSection(lines = []) {
  const categories = [];
  const all = [];

  for (const rawLine of lines) {
    const line = stripBullet(rawLine.trim());
    if (!line) continue;

    const colonIndex = line.indexOf(':');
    if (colonIndex > 1 && colonIndex < 35) {
      const categoryName = line.slice(0, colonIndex).trim();
      const itemsText = line.slice(colonIndex + 1).trim();
      const items = splitSkillItems(itemsText);
      if (items.length > 0) {
        categories.push({ name: categoryName, items });
        all.push(...items);
        continue;
      }
    }

    const items = splitSkillItems(line);
    if (items.length > 0) {
      all.push(...items);
    }
  }

  if (categories.length === 0 && all.length > 0) {
    categories.push({ name: 'Technical Skills', items: all });
  }

  return { categories, all };
}

function splitBlocksByBlankLines(lines) {
  const blocks = [];
  let current = [];
  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed) {
      if (current.length > 0) {
        blocks.push(current);
        current = [];
      }
    } else {
      current.push(trimmed);
    }
  }
  if (current.length > 0) blocks.push(current);
  return blocks;
}

function parseEducationSection(lines = []) {
  const rawBlocks = splitBlocksByBlankLines(lines);
  const blocks = [];

  // Further split blocks if multiple degrees exist without blank lines
  const DEGREE_OR_INST_RE =
    /\b(b\.?tech|m\.?tech|b\.?e\.?|b\.?s\.?|m\.?s\.?|bachelor|master|diploma|university|institute|college|school|iiit|iit|nit|cbse|icse|high school)\b/i;

  for (const block of rawBlocks) {
    let sub = [];
    for (const line of block) {
      if (
        sub.length >= 2 &&
        !isBullet(line) &&
        DEGREE_OR_INST_RE.test(line) &&
        (DATE_RANGE_RE.test(line) || sub.some((s) => DEGREE_OR_INST_RE.test(s)))
      ) {
        blocks.push(sub);
        sub = [line];
      } else {
        sub.push(line);
      }
    }
    if (sub.length > 0) blocks.push(sub);
  }

  return blocks.map((block) => {
    let institution = null;
    let degree = null;
    let field = null;
    let duration = null;
    let grade = null;
    const highlights = [];

    for (const rawLine of block) {
      const line = stripBullet(rawLine);

      const dateMatch = line.match(DATE_RANGE_RE) || line.match(SINGLE_YEAR_OR_MONTH_RE);
      if (dateMatch && !duration) {
        duration = dateMatch[0].trim();
      }

      const gradeMatch = line.match(
        /(?:cgpa|gpa|percentage|grade|score)\s*[:\-]?\s*[\d.]+\s*(?:\/\s*[\d.]+|%)?/i
      ) || line.match(/\b\d{2}(?:\.\d+)?%\b/);
      if (gradeMatch && !grade) {
        grade = gradeMatch[0].trim();
      }

      const cleanedLine = line
        .replace(DATE_RANGE_RE, '')
        .replace(/(?:cgpa|gpa|percentage|grade)\s*[:\-]?\s*[\d.]+\s*(?:\/\s*[\d.]+|%)?/i, '')
        .replace(/[|•·]+/g, ' | ')
        .replace(/^[\s|,\-–—]+|[\s|,\-–—]+$/g, '')
        .trim();

      if (!cleanedLine) continue;

      if (isBullet(rawLine)) {
        highlights.push(cleanedLine);
        continue;
      }

      const parts = cleanedLine.split('|').map((p) => p.trim()).filter(Boolean);
      for (const part of parts) {
        if (/\b(university|institute|college|school|academy|iiit|iit|nit)\b/i.test(part) && !institution) {
          institution = part;
        } else if (
          /\b(b\.?tech|m\.?tech|b\.?e\.?|b\.?sc|m\.?sc|b\.?s\.?|m\.?s\.?|bachelor|master|phd|diploma|xii|x|high school|senior secondary)\b/i.test(
            part
          ) &&
          !degree
        ) {
          degree = part;
        } else if (!institution) {
          institution = part;
        } else if (!degree) {
          degree = part;
        } else if (!field && part.length < 70) {
          field = part;
        } else {
          highlights.push(part);
        }
      }
    }

    return { institution, degree, field, duration, grade, highlights };
  });
}

function parseExperienceSection(lines = []) {
  const nonEmpty = lines.map((l) => l.trim()).filter(Boolean);
  if (nonEmpty.length === 0) return [];

  // Group into entries whenever we hit a non-bullet line that carries a date range
  // or follows bullet lines from a previous role
  const entries = [];
  let current = null;

  for (const rawLine of nonEmpty) {
    const isBulletedHeading = looksLikeBulletedHeading(rawLine);
    const bullet = isBullet(rawLine) && !isBulletedHeading;
    const line = stripBullet(rawLine);
    const hasDate = DATE_RANGE_RE.test(line);

    const startsNewEntry =
      !bullet &&
      (!current ||
        (current.highlights.length > 0) ||
        (hasDate && current.duration));

    if (startsNewEntry) {
      current = { headerLines: [line], highlights: [], duration: null };
      if (hasDate) current.duration = line.match(DATE_RANGE_RE)[0].trim();
      entries.push(current);
    } else if (!bullet && current.highlights.length === 0 && current.headerLines.length < 2) {
      current.headerLines.push(line);
      if (hasDate && !current.duration) {
        current.duration = line.match(DATE_RANGE_RE)[0].trim();
      }
    } else {
      if (!current) {
        current = { headerLines: [], highlights: [], duration: null };
        entries.push(current);
      }
      current.highlights.push(line);
    }
  }

  return entries.map((entry) => {
    let role = null;
    let company = null;
    let location = null;
    const duration = entry.duration;

    const cleanedHeaders = entry.headerLines
      .map((h) => (duration ? h.replace(duration, '').trim() : h))
      .map((h) => h.replace(/^[|,\-–—\s]+|[|,\-–—\s]+$/g, '').trim())
      .filter(Boolean);

    if (cleanedHeaders.length === 1) {
      const parts = cleanedHeaders[0].split(/\s+[|@–—]\s+|\s+at\s+/i).map((p) => p.trim()).filter(Boolean);
      role = parts[0] || null;
      company = parts[1] || null;
      location = parts[2] || null;
    } else if (cleanedHeaders.length >= 2) {
      role = cleanedHeaders[0];
      const secondParts = cleanedHeaders[1].split(/\s+[|•·]\s+/).map((p) => p.trim()).filter(Boolean);
      company = secondParts[0] || null;
      location = secondParts[1] || null;
    }

    return {
      company,
      role,
      duration,
      location,
      highlights: entry.highlights,
    };
  });
}

function looksLikeBulletedHeading(rawLine) {
  if (!isBullet(rawLine)) return false;
  const line = stripBullet(rawLine.trim());
  if (!line || line.length > 90) return false;
  if (ACTION_VERB_START_RE.test(line)) return false;
  if (/[.!?]$/.test(line)) return false;
  return DATE_RANGE_RE.test(line) || TRAILING_PROJECT_DATE_RE.test(line);
}

function parseProjectsSection(lines = []) {
  const nonEmpty = lines.map((l) => l.trim()).filter(Boolean);
  if (nonEmpty.length === 0) return [];

  const entries = [];
  let current = null;

  for (const rawLine of nonEmpty) {
    const isBulletedHeading = looksLikeBulletedHeading(rawLine);
    const bullet = isBullet(rawLine) && !isBulletedHeading;
    const line = stripBullet(rawLine);
    const isTechMeta = /^(?:tech\s*stack|technologies|tools|built with|stack)\s*:/i.test(line);
    const isUrlLine =
      /^(?:github|repo|repository|live|demo|url|link)\s*:/i.test(line) ||
      /^https?:\/\//i.test(line);

    const isContinuationFragment =
      !bullet &&
      (/^[a-z,.;:)\]]/.test(line) || (current && current.highlights.length > 0 && line.length <= 20 && /^[a-z.]/.test(line)));

    if (isContinuationFragment && current) {
      if (current.highlights.length > 0) {
        const lastIdx = current.highlights.length - 1;
        const prev = current.highlights[lastIdx];
        current.highlights[lastIdx] = prev.endsWith('-')
          ? `${prev.slice(0, -1)}${line}`
          : `${prev} ${line}`;
      } else if (current.description) {
        current.description = `${current.description} ${line}`;
      }
      continue;
    }

    const startsNewProject =
      !bullet &&
      !isTechMeta &&
      !isUrlLine &&
      (!current ||
        isBulletedHeading ||
        current.highlights.length > 0 ||
        current.description ||
        current.techStack.length > 0);

    if (startsNewProject) {
      current = {
        name: null,
        duration: null,
        description: null,
        techStack: [],
        liveUrl: null,
        repoUrl: null,
        highlights: [],
      };

      let headerText = line;

      // Extract trailing date (e.g. "BlogApplication April 2025", "Chat Application September 2025")
      const dateMatch = headerText.match(TRAILING_PROJECT_DATE_RE);
      if (dateMatch) {
        current.duration = dateMatch[1].trim();
        headerText = headerText
          .slice(0, dateMatch.index)
          .replace(/[\s|,\-–—]+$/, '')
          .trim();
      }

      // Handle "Project Name | React, Node.js, PostgreSQL" or "Project Name — React, Node.js"
      const parts = headerText.split(/\s+[|–—]\s+/).map((p) => p.trim()).filter(Boolean);
      current.name = parts[0] || headerText || line;

      // Strip inline URLs from project header if present
      const headerUrls = line.match(URL_RE) || [];
      for (const rawUrl of headerUrls) {
        const normalized = normalizeUrl(rawUrl);
        if (!normalized) continue;
        if (normalized.toLowerCase().includes('github.com')) {
          current.repoUrl = current.repoUrl || normalized;
        } else {
          current.liveUrl = current.liveUrl || normalized;
        }
        current.name = current.name.replace(rawUrl, '').trim();
      }

      if (parts.length > 1) {
        const extra = parts.slice(1).join(', ').replace(URL_RE, '').trim();
        if (extra && extra.split(',').length >= 2) {
          current.techStack.push(
            ...extra.split(',').map((t) => t.trim()).filter(Boolean)
          );
        } else if (extra && !current.description) {
          current.description = extra;
        }
      }

      entries.push(current);
      continue;
    }

    if (!current) {
      current = {
        name: line,
        duration: null,
        description: null,
        techStack: [],
        liveUrl: null,
        repoUrl: null,
        highlights: [],
      };
      entries.push(current);
      continue;
    }

    if (isTechMeta) {
      const techText = line.replace(/^(?:tech\s*stack|technologies|tools|built with|stack)\s*:\s*/i, '');
      current.techStack.push(
        ...techText.split(/[,|•·]/).map((t) => t.trim()).filter(Boolean)
      );
      continue;
    }

    const lineUrls = line.match(URL_RE) || [];
    if (lineUrls.length > 0 && isUrlLine) {
      for (const rawUrl of lineUrls) {
        const normalized = normalizeUrl(rawUrl);
        if (!normalized) continue;
        if (normalized.toLowerCase().includes('github.com') || /^github|repo/i.test(line)) {
          current.repoUrl = current.repoUrl || normalized;
        } else {
          current.liveUrl = current.liveUrl || normalized;
        }
      }
      continue;
    }

    if (bullet) {
      current.highlights.push(line);
    } else if (!current.description) {
      // Clean trailing bare "Link" token from subtitle lines like "Self-Guided Link"
      const cleanedSubtitle = line.replace(/\s+\bLink\b$/i, '').trim();
      if (cleanedSubtitle && cleanedSubtitle.toLowerCase() !== 'link') {
        current.description = cleanedSubtitle;
      }
    } else {
      current.highlights.push(line);
    }
  }

  return entries;
}

function parseCertLine(line) {
  const cleaned = stripBullet(line);
  const urlMatch = cleaned.match(URL_RE);
  const credentialUrl = urlMatch ? normalizeUrl(urlMatch[0]) : null;
  const textWithoutUrl = urlMatch ? cleaned.replace(urlMatch[0], '').trim() : cleaned;

  const dateMatch = textWithoutUrl.match(SINGLE_YEAR_OR_MONTH_RE);
  const date = dateMatch ? dateMatch[0].trim() : null;
  const withoutDate = date ? textWithoutUrl.replace(date, '').replace(/[()]/g, '').trim() : textWithoutUrl;

  const parts = withoutDate.split(/\s*(?:\||–|—|\s-\s)\s*/).map((p) => p.trim()).filter(Boolean);
  return {
    title: parts[0] || cleaned,
    issuer: parts[1] || null,
    date,
    credentialUrl,
  };
}

function parseCertificationsAndAchievements(sections) {
  const certifications = [];
  const achievements = [];

  for (const rawLine of sections.certifications || []) {
    const trimmed = rawLine.trim();
    if (trimmed) certifications.push(parseCertLine(trimmed));
  }

  for (const rawLine of sections.achievements || []) {
    const cleaned = stripBullet(rawLine.trim());
    if (cleaned) achievements.push(cleaned);
  }

  for (const rawLine of sections.certifications_achievements || []) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    const cleaned = stripBullet(trimmed);
    const looksLikeCert =
      /\b(certified|certification|certificate|aws|azure|gcp|google|coursera|udemy|meta|oracle|cisco|nptel)\b/i.test(
        cleaned
      );

    if (looksLikeCert) {
      certifications.push(parseCertLine(cleaned));
    } else {
      achievements.push(cleaned);
    }
  }

  return { certifications, achievements };
}

/**
 * Deterministic, zero-API-key resume parser that turns plain PDF text into
 * structured portfolio JSON using heading detection and layout heuristics.
 */
export function parseWithHeuristics(rawText, annotationLinks = []) {
  const text = mergeWrappedBulletLines(rawText);
  const profile = createEmptyProfile();
  const { headerLines, sections } = splitIntoSections(text);
  const { name, headline, contact } = extractContactAndHeader(
    headerLines,
    text,
    annotationLinks
  );

  profile.name = name;
  profile.headline = headline;
  profile.contact = contact;
  profile.about = parseAboutSection(sections.about);
  profile.skills = parseSkillsSection(sections.skills);
  profile.education = parseEducationSection(sections.education);
  profile.experience = parseExperienceSection(sections.experience);
  profile.projects = parseProjectsSection(sections.projects);

  const { certifications, achievements } = parseCertificationsAndAchievements(sections);
  profile.certifications = certifications;
  profile.achievements = achievements;

  return profile;
}
