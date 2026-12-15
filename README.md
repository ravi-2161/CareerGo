# CareerGo

CareerGo is an AI-powered career guidance, learning roadmap, skill-gap analysis, resume review, and mock interview preparation application built with Node.js, Express, vanilla ES modules, Capacitor Android, Supabase (Auth, PostgreSQL with Row Level Security, and private Storage), and the server-side Gemini API.

## Architecture

- **Web & API Server (`server.js`, `server/`)**: Express 5 server serving the frontend static assets, legal pages, health endpoints, and authenticated `/api/v1/*` endpoints.
- **Database, Auth & Storage (`supabase/migrations/`)**: Supabase Auth (Email/Password and Google OAuth), PostgreSQL tables protected by `auth.uid()` Row Level Security policies, and private Storage buckets (`careergo-resumes`, `careergo-certificates`, `careergo-learning-materials`, `careergo-assets`).
- **Frontend (`frontend/`)**: Responsive single-page application using ES modules, Supabase JS client, and in-app PDF/DOCX/TXT document viewer.
- **Mobile (`android/`, `capacitor.config.json`)**: Capacitor Android wrapper for mobile web deployment.

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `GEMINI_API_KEY`.
3. Start the server:
   ```bash
   npm start
   ```
   The app and API listen on `http://localhost:3000`.

## Verification

```bash
npm run build
npm run lint
```
