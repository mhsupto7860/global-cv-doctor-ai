# Global CV Doctor AI

Free bilingual (English/Bengali) CV checker starter. The static website is hosted on GitHub Pages. A separate Cloudflare Worker can connect Gemini without exposing the API key in browser code.

## Website deployment
The site is configured to publish from the repository's `main` branch. GitHub Pages runs its own `pages build and deployment` workflow after changes are pushed. Check the **Actions** tab for the latest deployment result. When successful, the site URL is:
https://mhsupto7860.github.io/global-cv-doctor-ai/

## AI backend (optional)
The current browser app provides a basic local CV structure check. For AI feedback, deploy `worker/worker.js` as a Cloudflare Worker:
1. Create/sign in to Cloudflare.
2. Install Wrangler: `npm install -g wrangler`.
3. In the worker folder run `wrangler login`.
4. Add the Gemini key as a server-side secret: `wrangler secret put GEMINI_API_KEY`.
5. Set `ALLOWED_ORIGIN` to `https://mhsupto7860.github.io` in Worker environment variables.
6. Deploy with `wrangler deploy`.
7. Copy the Worker URL and set `API_URL` in the top of `app.js` to that URL (without trailing slash).

Never put an API key in `app.js`, HTML or any public repository file. Check Gemini's current free-tier quota, pricing, region eligibility and data-use terms before enabling it. Free usage is not unlimited and provider quotas can change.

## Privacy and limitations
- The original CV file is read in the browser; this app does not upload or store the original file.
- When AI is enabled, extracted CV text is sent to the configured AI provider for analysis. Tell users this clearly and review the provider's data terms.
- No database or user accounts are included.
- Image-only/scanned PDFs need OCR and are not supported yet.
- The score is approximate feedback, not a hiring decision or guaranteed ATS result.
- Add rate limiting/abuse protection and a privacy policy before promoting the public service.
