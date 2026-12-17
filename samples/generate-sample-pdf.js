import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(path.resolve(__dirname, '../backend/package.json'));
const PDFDocument = require('pdfkit');

const OUTPUT_PATH = path.join(__dirname, 'sample-resume-alex-sharma.pdf');

function addSectionTitle(doc, title) {
  doc.moveDown(0.75);
  doc.font('Helvetica-Bold').fontSize(11.5).fillColor('#0F172A').text(title.toUpperCase());
  const y = doc.y + 2;
  doc.moveTo(50, y).lineTo(545, y).lineWidth(0.8).strokeColor('#CBD5E1').stroke();
  doc.moveDown(0.45);
}

function addBullet(doc, text) {
  doc.font('Helvetica').fontSize(9.5).fillColor('#334155').text(`•  ${text}`, {
    indent: 8,
    lineGap: 2,
  });
}

function generateSampleResume() {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const stream = fs.createWriteStream(OUTPUT_PATH);

    stream.on('finish', () => resolve(OUTPUT_PATH));
    stream.on('error', reject);
    doc.pipe(stream);

    // Header
    doc.font('Helvetica-Bold').fontSize(20).fillColor('#0F172A').text('Alex Sharma');
    doc.font('Helvetica').fontSize(11).fillColor('#2563EB').text('Full Stack Developer & Software Engineering Undergraduate');
    doc.moveDown(0.25);
    doc
      .font('Helvetica')
      .fontSize(9.2)
      .fillColor('#475569')
      .text(
        'Jaipur, India | alex.sharma.demo@example.com | +91 98765 01234 | https://github.com/alexsharma-demo | https://linkedin.com/in/alexsharma-demo'
      );

    // About Me
    addSectionTitle(doc, 'About Me');
    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor('#334155')
      .text(
        'Final-year Computer Science undergraduate focused on building fast, accessible full-stack web applications with React, Node.js, and PostgreSQL. Experienced in designing REST APIs, real-time dashboards, and developer tooling.',
        { lineGap: 2 }
      );

    // Education
    addSectionTitle(doc, 'Education');
    doc.font('Helvetica-Bold').fontSize(10).fillColor('#0F172A').text('Indian Institute of Information Technology, Kota | 2023 - 2027');
    doc.font('Helvetica').fontSize(9.5).fillColor('#334155').text('B.Tech in Computer Science & Engineering | CGPA: 8.85/10');
    addBullet(doc, 'Relevant Coursework: Data Structures & Algorithms, DBMS, Operating Systems, Computer Networks');

    // Work Experience
    addSectionTitle(doc, 'Experience');
    doc.font('Helvetica-Bold').fontSize(10).fillColor('#0F172A').text('Software Engineering Intern | CloudPulse Labs | May 2025 - Jul 2025');
    addBullet(doc, 'Built a React and TypeScript analytics dashboard reducing client report generation time by 42%.');
    addBullet(doc, 'Designed RESTful Node.js endpoints with Redis caching, improving p95 API latency from 310ms to 95ms.');
    addBullet(doc, 'Collaborated with a 4-person agile team to ship automated end-to-end tests in GitHub Actions.');

    doc.moveDown(0.35);
    doc.font('Helvetica-Bold').fontSize(10).fillColor('#0F172A').text('Open Source Contributor | DevTools Collective | Jan 2025 - Apr 2025');
    addBullet(doc, 'Implemented accessible keyboard navigation and dark-mode tokens across 12 shared UI components.');
    addBullet(doc, 'Resolved 9 documented issues and improved unit test coverage from 74% to 91%.');

    // Technical Skills
    addSectionTitle(doc, 'Technical Skills');
    doc.font('Helvetica').fontSize(9.5).fillColor('#334155');
    doc.text('Languages: JavaScript, TypeScript, Python, Java, SQL');
    doc.text('Frontend: React, Next.js, Tailwind CSS, HTML5, CSS3');
    doc.text('Backend: Node.js, Express, FastAPI, PostgreSQL, MongoDB, Redis');
    doc.text('Tools & Cloud: Git, Docker, GitHub Actions, AWS (EC2, S3), Linux');

    // Projects
    addSectionTitle(doc, 'Projects');
    doc.font('Helvetica-Bold').fontSize(10).fillColor('#0F172A').text('Analytics Dashboard | React, Node.js, PostgreSQL, Tailwind CSS');
    doc.font('Helvetica').fontSize(9.5).fillColor('#334155').text('GitHub: https://github.com/alexsharma-demo/analytics-dashboard');
    addBullet(doc, 'Full-stack telemetry platform tracking API latency, error rates, and active sessions in real time.');
    addBullet(doc, 'Added CSV/PDF report exports and role-based project views.');

    doc.moveDown(0.35);
    doc.font('Helvetica-Bold').fontSize(10).fillColor('#0F172A').text('Career Platform | Next.js, Express, MongoDB, Docker');
    doc.font('Helvetica').fontSize(9.5).fillColor('#334155').text('GitHub: https://github.com/alexsharma-demo/career-platform');
    addBullet(doc, 'Campus placement tracker enabling students to filter opportunities and monitor interview stages.');
    addBullet(doc, 'Implemented automated email reminders and resume checklist verification.');

    // Certifications & Achievements
    addSectionTitle(doc, 'Certifications');
    addBullet(doc, 'AWS Certified Cloud Practitioner - Amazon Web Services (2025)');
    addBullet(doc, 'Meta Front-End Developer Professional Certificate - Coursera (2024)');

    addSectionTitle(doc, 'Achievements');
    addBullet(doc, 'Winner, National FinTech Hackathon 2025 among 180+ participating college teams.');
    addBullet(doc, 'Solved 450+ algorithmic problems across LeetCode and Codeforces.');

    doc.end();
  });
}

generateSampleResume()
  .then((out) => {
    console.log(`Generated synthetic sample resume at: ${out}`);
  })
  .catch((err) => {
    console.error('Failed to generate sample PDF:', err);
    process.exit(1);
  });
