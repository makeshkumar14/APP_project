# Notes2Quiz Frontend (Vite + React + TypeScript)

A lightweight client-only web app that generates practice quizzes from uploaded notes. Supports PDF, DOCX, and TXT directly in the browser using pdf.js and Mammoth.

## Features
- File upload via click or drag-and-drop
- Client-side text extraction for PDF/DOCX/TXT (no server needed)
- Heuristic quiz generation (fill-in-the-blank + simple term questions)
- View questions with marked correct answers
- Export quiz as JSON

## Requirements
- Node.js 18+ and npm (or pnpm/yarn)

## Setup
```bash
# Install dependencies
npm install

# Start dev server (opens browser)
npm run dev

# Type-check
npm run typecheck

# Production build
npm run build

# Preview production build
npm run preview
```

## Project Structure
```
.
├─ index.html
├─ package.json
├─ tsconfig.json
├─ tsconfig.node.json
├─ vite.config.ts
└─ src/
   ├─ main.tsx
   ├─ App.tsx
   ├─ styles.css
   ├─ components/
   │  └─ FileUpload.tsx
   └─ utils/
      ├─ extractText.ts  # PDF/DOCX/TXT extraction
      └─ generateQuiz.ts # Heuristic quiz generator
```

## Notes on Text Extraction
- PDF: Uses pdf.js text content; scanned PDFs without OCR will not yield text.
- DOCX: Uses Mammoth to extract raw text.
- TXT: Reads file content as-is.

## Customization
- Tune quiz size/logic in `src/utils/generateQuiz.ts`.
- Adjust styles in `src/styles.css`.

## Browser Support
Modern Chromium, Firefox, and Safari.

## License
MIT

