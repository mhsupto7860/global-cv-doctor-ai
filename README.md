# Global CV Doctor AI

A free, bilingual (English/Bengali) CV review and job-matching website. Static frontend is hosted on GitHub Pages; AI analysis runs through a Cloudflare Worker so the Gemini API key stays server-side.

## Current features

- PDF and DOCX text extraction in the browser.
- Gemini-powered CV review with strengths, issues, suggested rewrites, priority fixes, skills evidence and ATS risks.
- Deterministic CV audit covering 25+ text-based checks across contact details, sections, content quality, readability, ATS text signals and career evidence.
- Optional job-description matching with approximate keyword coverage and matched/missing terms.
- Review of extracted text so users can see what the parser actually read.
- English and Bengali report language.
- Print-to-PDF report export.
- Mobile responsive layout and drag/drop upload.

## Deployments

Website: https://mhsupto7860.github.io/global-cv-doctor-ai/

Cloudflare Worker: `global-cv-doctor-api`

The website uses the Worker endpoint configured in `app.js`. The Worker uses `GEMINI_API_KEY` as a server-side secret and defaults to `gemini-3.5-flash-lite`. Never place API keys in browser files or commit them to Git.

## Free-tier considerations

The application code and libraries used here are free/open source or have free usage tiers. Gemini API free-tier availability, quotas, model access and regional eligibility are controlled by Google and can change; free usage is not unlimited. The Worker can return a quota error when limits are reached.

## Important limitations

- AI CV score, deterministic audit score and ATS text score are advisory rubrics—not an employer ATS score, hiring probability or guarantee. ATS text score covers extracted text signals only; it cannot verify visual layout.
- Job keyword coverage is approximate text matching plus AI interpretation, not proof of skill or eligibility.
- Text extraction cannot reliably inspect visual columns, tables, font sizes, graphics, headers or footers. Users should visually inspect their original CV.
- Image-only/scanned PDFs trigger in-browser OCR for up to four pages using English and Bengali language data; OCR accuracy and browser performance can vary.
- This website does not persist user accounts or uploaded CV files. When AI analysis is used, extracted CV text is sent to Google's Gemini API through the Worker. Review Google's current data-use terms before using sensitive documents.
- Do not add skills, qualifications, dates or achievements unless they are true.

## Local development

Open the static site with a local web server. The frontend calls the Cloudflare Worker endpoint set in `app.js`. Keep the Gemini API key only in the Cloudflare Worker secret named `GEMINI_API_KEY`.
