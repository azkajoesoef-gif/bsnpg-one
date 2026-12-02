# BSNPG ONE

BSNPG ONE is an organizational management workspace built with Next.js App Router and Supabase.

## Stack
- Next.js (App Router)
- TypeScript
- Supabase (authentication, database, and potential storage integrations)
- Tailwind CSS

## Local development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env.local` and configure the public Supabase credentials:
   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
   ```
3. Start the app:
   ```bash
   npm run dev
   ```
4. Open http://localhost:3000.

Do not commit secrets or local environment files. Use the Supabase publishable key intended for browser use; privileged service-role credentials must never be exposed to the client.

## Current modules

| Module | Current behavior |
|---|---|
| Dashboard | Supabase count queries for core tables; errors are surfaced as unavailable states |
| Personel | Supabase member records with department relationship handling |
| Organisasi | Organization structure backed by departments, subject to the configured schema |
| BSNPG Academy | Schema-aware training management; schema/query errors are surfaced instead of silently substituting demo data when a live schema is detected |
| Kegiatan | Supabase-backed create, list, search, edit, delete, report-to-activity association, and CSV export; requires the operational migration |
| Laporan | Supabase-backed create, list, search, edit, delete, and CSV export; requires the operational migration |
| Dokumen | Private Supabase Storage upload, signed download, metadata listing/edit, delete, search, and CSV export; requires the operational migration |
| AI Assistant | Prototype responses; not connected to a live AI provider |

AI Assistant remains a prototype and is not connected to a live AI provider. Kegiatan, Laporan, and Dokumen use Supabase-backed operations; they are not usable until the operational migration has been applied to the configured Supabase project.

## Validation

GitHub Actions runs lint and build validation for pull-request changes. Verify the latest workflow status before deploying.

## Deployment

Deploy through the project's configured Vercel integration. Configure the same public Supabase environment variables in the relevant Vercel environment before deployment. Keep production changes behind reviewed pull requests.


## Operational module database setup (Kegiatan, Laporan, Dokumen)

A reviewed SQL migration is available at `supabase/migrations/202612020001_operational_modules.sql`. It creates the operational tables and a private document bucket, with row-level security restricting records/files to the authenticated creator. **It has not been executed against the live Supabase project.** Review and apply it in the Supabase SQL Editor before enabling the operational modules. The document bucket enforces a 20 MiB upload limit.
