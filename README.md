# Resume to Portfolio

A full-stack web application built for the **IIIT Kota — Work2Hire Full Stack Technical Assessment**. It accepts an uploaded PDF resume, extracts structured profile data on the backend without requiring any manual data entry, and automatically renders a clean, responsive portfolio website.

**Repository:** [https://github.com/priyanshu160923/Work2hireAssessment](https://github.com/priyanshu160923/Work2hireAssessment)

---

## Features

- **PDF Resume Upload & Validation:** Drag-and-drop or file picker with client-side and server-side validation (`.pdf` extension, MIME type, 5 MB size cap, `%PDF-` magic-byte check, and clear errors for corrupted, password-protected, or image-only PDFs).
- **Automatic Structured Extraction:** Extracts Name, Headline, About Me, Contact & Links, Education, Work Experience & Internships, Technical & Professional Skills, Projects, Certifications, and Achievements.
- **Zero-Hallucination & Graceful Omission:** Only renders sections and fields actually found in the uploaded PDF. Missing sections are omitted from both the layout and navigation bar without inventing details.
- **Responsive Portfolio Website:** Works cleanly across desktop and mobile viewports, includes a "Try Sample Resume" one-click demo using an anonymized PDF fixture, and supports Print / Save as PDF.

---

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, `lucide-react`
- **Backend:** Node.js, Express, `multer` (in-memory upload), `pdfjs-dist` (Mozilla PDF.js), `dotenv`, `cors`
- **Optional AI Enhancement:** Google Gemini REST API (via native `fetch` when `GEMINI_API_KEY` is provided)
- **Testing:** Node.js built-in test runner (`node --test`) + `pdfkit` for generating the synthetic sample PDF

---

## Project Structure

```text
Work2hireAssessment/
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── samples/
│   ├── generate-sample-pdf.js
│   └── sample-resume-alex-sharma.pdf
├── screenshots/
│   └── CHECKLIST.md
├── backend/
│   ├── package.json
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── config/env.js
│   │   ├── middleware/upload.js
│   │   ├── routes/resumeRoutes.js
│   │   ├── services/
│   │   │   ├── pdfExtractor.js
│   │   │   ├── heuristicParser.js
│   │   │   ├── llmParser.js
│   │   │   ├── resumeService.js
│   │   │   └── schema.js
│   │   └── utils/AppError.js
│   └── tests/parser.test.js
└── frontend/
    ├── package.json
    ├── index.html
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── index.css
        ├── services/api.js
        └── components/
            ├── UploadSection.jsx
            ├── PortfolioView.jsx
            └── sections/
                ├── HeroSection.jsx
                ├── AboutSection.jsx
                ├── ExperienceSection.jsx
                ├── ProjectsSection.jsx
                ├── SkillsSection.jsx
                ├── EducationSection.jsx
                ├── AchievementsSection.jsx
                └── ContactFooter.jsx
```

---

## Setup & Execution Instructions

### 1. Prerequisites
- **Node.js** v20+ (tested on Node v24) and **npm**

### 2. Clone & Install Dependencies

```bash
git clone https://github.com/priyanshu160923/Work2hireAssessment.git
cd Work2hireAssessment
npm run install:all
```

> On Windows PowerShell if `npm.ps1` is blocked by execution policy, use `npm.cmd run install:all`.

### 3. Environment Configuration (Optional)
Copy `.env.example` to `.env` if you want to customize ports or enable optional Gemini AI parsing:

```bash
cp .env.example .env
```

Available variables in `.env`:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `5000` | Backend Express server port |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed frontend origin for CORS |
| `MAX_FILE_SIZE_MB` | `5` | Maximum upload size in megabytes |
| `GEMINI_API_KEY` | *(empty)* | Optional Google Gemini API key for AI-assisted structured extraction |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Gemini model used when `GEMINI_API_KEY` is set |

**Zero-Config Mode:** If `GEMINI_API_KEY` is left blank, the application automatically runs using the built-in deterministic heuristic parser (`heuristicParser.js`). No external API key is required to run or evaluate the project.

### 4. Run the Application
Start both backend (`http://localhost:5000`) and frontend (`http://localhost:5173`) concurrently:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser. You can upload any text-based PDF resume or click **Try Sample Resume** to test with `samples/sample-resume-alex-sharma.pdf`.

### 5. Run Tests & Production Build

```bash
# Run backend unit and API integration tests
npm test

# Build frontend for production
npm run build
```

---

## Implementation Approach

1. **Secure In-Memory Upload (`upload.js`):** Multer stores the uploaded PDF in memory rather than writing temporary files to disk, enforcing file size limits, `.pdf` extension/MIME checks, and `%PDF-` magic-byte verification.
2. **Text Extraction & Edge-Case Guards (`pdfExtractor.js`):** `pdfjs-dist` reconstructs normalized, line-preserving text from the PDF buffer and surfaces clear, user-friendly errors if the PDF is password-protected, corrupted, or a scanned image with no extractable text.
3. **Hybrid Extraction Pipeline (`resumeService.js`):**
   - If `GEMINI_API_KEY` is configured, `llmParser.js` requests strict JSON output at `temperature: 0` with explicit instructions never to invent missing details. If the API call fails or hits quota limits, the service automatically falls back to `heuristicParser.js`.
   - If no API key is configured, `heuristicParser.js` splits the resume into canonical sections using heading detection, regex matching for contact/links/dates/grades, and bullet grouping.
4. **Schema Sanitization (`schema.js`):** Normalizes URLs, deduplicates skills/links, and guarantees a consistent JSON contract where missing fields stay `null` or `[]`.
5. **Adaptive Portfolio UI (`PortfolioView.jsx` & `sections/*`):** Each section component checks whether its data is present and returns `null` when empty, dynamically updating both the page layout and the navigation bar.

---

## Screenshots

Capture the screenshots listed in [screenshots/CHECKLIST.md](screenshots/CHECKLIST.md) and embed them here before submitting your repository.
