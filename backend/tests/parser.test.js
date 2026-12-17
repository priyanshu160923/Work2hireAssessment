import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createApp } from '../src/app.js';
import { parseWithHeuristics } from '../src/services/heuristicParser.js';
import { sanitizePortfolioData } from '../src/services/schema.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SAMPLE_PDF_PATH = path.resolve(__dirname, '../../samples/sample-resume-alex-sharma.pdf');

describe('Heuristic Resume Parser', () => {
  it('extracts structured sections cleanly from full resume text', () => {
    const sampleText = `
Alex Sharma
Full Stack Developer
Jaipur, India | alex@example.com | +91 98765 01234 | https://github.com/alex-demo

About Me
Passionate builder creating clean, accessible web applications.

Education
IIIT Kota | 2023 - 2027
B.Tech in Computer Science | CGPA: 8.9/10

Experience
Software Intern | Acme Corp | May 2025 - Jul 2025
• Built React dashboard components and REST endpoints.

Technical Skills
Frontend: React, Tailwind CSS
Backend: Node.js, PostgreSQL

Projects
Portfolio Builder | React, Express
• Automated portfolio generation from uploaded PDF resumes.

Certifications
• AWS Cloud Practitioner - AWS (2025)

Achievements
• Winner, Campus Hackathon 2025
`;

    const parsed = sanitizePortfolioData(parseWithHeuristics(sampleText));

    assert.equal(parsed.name, 'Alex Sharma');
    assert.equal(parsed.headline, 'Full Stack Developer');
    assert.equal(parsed.contact.email, 'alex@example.com');
    assert.equal(parsed.contact.links.length, 1);
    assert.equal(parsed.contact.links[0].label, 'GitHub');
    assert.match(parsed.about, /Passionate builder/);
    assert.equal(parsed.education.length, 1);
    assert.equal(parsed.experience.length, 1);
    assert.equal(parsed.experience[0].company, 'Acme Corp');
    assert.equal(parsed.skills.categories.length, 2);
    assert.ok(parsed.skills.all.includes('React'));
    assert.equal(parsed.projects.length, 1);
    assert.equal(parsed.certifications.length, 1);
    assert.equal(parsed.achievements.length, 1);
  });

  it('omits missing sections gracefully without inventing data', () => {
    const minimalResume = `
Priya Verma
Backend Engineer
priya@example.com

Skills
Python, FastAPI, Docker
`;

    const parsed = sanitizePortfolioData(parseWithHeuristics(minimalResume));

    assert.equal(parsed.name, 'Priya Verma');
    assert.equal(parsed.headline, 'Backend Engineer');
    assert.equal(parsed.about, null);
    assert.deepEqual(parsed.education, []);
    assert.deepEqual(parsed.experience, []);
    assert.deepEqual(parsed.projects, []);
    assert.deepEqual(parsed.certifications, []);
    assert.deepEqual(parsed.achievements, []);
    assert.deepEqual(parsed.skills.all, ['Python', 'FastAPI', 'Docker']);
  });

  it('merges wrapped bullet lines and splits bulleted project headers without creating fragment cards', () => {
    const wrappedResume = `
Priyanshu Test
Full Stack Developer
priyanshu@example.com

Projects
BlogApplication April 2025
Self-Guided Link
• Built real-time collaboration editor backed by Node.js and
Express, containing room chat synchronization.
• Integrated user authentication using JWT tokens and session
manage-
ment.
• Chat Application September 2025
Self-Guided Link
• Developed responsive UI with HTML5 structure, CSS Flexbox/Grid
layouts, and vanilla JavaScript for dynamic message
rendering.
• Implemented WebSocket connections using Socket.io for
bidirectional real-time messaging and user presence indicators.
`;

    const parsed = sanitizePortfolioData(parseWithHeuristics(wrappedResume));

    assert.equal(parsed.projects.length, 2);
    assert.equal(parsed.projects[0].name, 'BlogApplication');
    assert.equal(parsed.projects[0].duration, 'April 2025');
    assert.equal(parsed.projects[0].description, 'Self-Guided');
    assert.equal(parsed.projects[0].highlights.length, 2);
    assert.match(parsed.projects[0].highlights[0], /Node\.js and Express, containing room chat synchronization\.$/);
    assert.match(parsed.projects[0].highlights[1], /session management\.$/);

    assert.equal(parsed.projects[1].name, 'Chat Application');
    assert.equal(parsed.projects[1].duration, 'September 2025');
    assert.equal(parsed.projects[1].highlights.length, 2);
    assert.match(parsed.projects[1].highlights[0], /dynamic message rendering\.$/);
  });
});

describe('Resume API Endpoints', () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('GET /api/health returns service status', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(typeof body.llmEnabled, 'boolean');
  });

  it('POST /api/parse-resume rejects non-PDF uploads gracefully', async () => {
    const form = new FormData();
    form.append('resume', new Blob(['plain text file'], { type: 'text/plain' }), 'notes.txt');

    const res = await fetch(`${baseUrl}/api/parse-resume`, {
      method: 'POST',
      body: form,
    });

    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.error.code, 'INVALID_FILE_TYPE');
  });

  it('POST /api/parse-resume rejects spoofed PDF magic bytes', async () => {
    const form = new FormData();
    form.append('resume', new Blob(['not actually a pdf'], { type: 'application/pdf' }), 'fake.pdf');

    const res = await fetch(`${baseUrl}/api/parse-resume`, {
      method: 'POST',
      body: form,
    });

    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.error.code, 'INVALID_PDF_SIGNATURE');
  });

  it('POST /api/parse-resume parses the synthetic sample PDF end-to-end', async () => {
    const pdfBytes = await fs.readFile(SAMPLE_PDF_PATH);
    const form = new FormData();
    form.append(
      'resume',
      new Blob([pdfBytes], { type: 'application/pdf' }),
      'sample-resume-alex-sharma.pdf'
    );

    const res = await fetch(`${baseUrl}/api/parse-resume`, {
      method: 'POST',
      body: form,
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.name, 'Alex Sharma');
    assert.equal(body.data.contact.links.length, 2);
    assert.ok(body.data.experience.length >= 2);
    assert.ok(body.data.projects.length >= 2);
    assert.ok(body.data.skills.all.includes('AWS (EC2, S3)'));
    assert.ok(body.data.education.length >= 1);
    assert.equal(
      body.data.certifications[1].title,
      'Meta Front-End Developer Professional Certificate'
    );
    assert.equal(body.data.certifications[1].issuer, 'Coursera');
  });

  it('GET /api/sample-resume returns the synthetic PDF', async () => {
    const res = await fetch(`${baseUrl}/api/sample-resume`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'application/pdf');
  });

  it('POST /api/parse-resume handles corrupted PDF buffers with 422', async () => {
    const form = new FormData();
    form.append('resume', new Blob(['%PDF-1.4\ncorrupted-body'], { type: 'application/pdf' }), 'broken.pdf');

    const res = await fetch(`${baseUrl}/api/parse-resume`, {
      method: 'POST',
      body: form,
    });

    assert.equal(res.status, 422);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.error.code, 'PDF_PARSE_FAILED');
  });
});
