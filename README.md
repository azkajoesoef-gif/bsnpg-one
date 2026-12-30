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
| Pengamanan Suara | Preview workflow for period context, master TPS, witness assignment, aggregate DPT/visitasi with a per-TPS 50% checklist cap, BSNPG TPS roster (10 management members then members), searchable/filterable all-TPS network directory with CSV export, SK metadata register, source-aware result intake, and internal review. These new DPT/network/SK records are local demo data only; no voter-level DPT is imported and no SK is issued/uploaded. |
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

A reviewed SQL migration is available at `supabase/migrations/202612020001_operational_modules.sql`. It creates the operational tables and a private document bucket, with row-level security restricting records/files to the authenticated creator. Report-to-activity links are constrained at database level so a report cannot reference another user’s activity. **The migration has not been executed against the live Supabase project.**

Activation checklist:
1. Open the Supabase project configured for this deployment and verify it is the intended environment.
2. Review the SQL migration in `supabase/migrations/202612020001_operational_modules.sql`.
3. Run the migration in Supabase SQL Editor using an authorized project administrator.
4. Verify that `activities`, `reports`, and `documents` exist, RLS is enabled, and the private `bsnpg-documents` bucket has a 20 MiB limit.
5. Sign in with a test account and verify create, read, update, delete, report/activity association, upload, signed download, and CSV export. Also verify that a second account cannot read or mutate the first account’s records/files.
6. Only after these checks pass should the change be considered ready for production rollout.

The migration is not run by GitHub Actions and this repository connection does not apply it to Supabase automatically.


## BSNPG ONE Saksi — four-phase field workflow preview

The separate mobile-first witness experience is available at `/saksi` with a dedicated sign-in page at `/saksi/login`. Its current preview organizes witness work into four phases:

1. Before voting: mandate, arrival, KPPS registration, witness identification, voter-list copy and TPS preparation.
2. During voting: observe the voting process and record factual incidents.
3. During counting: record the witness's own notes, compare them with C.HASIL, and record any objection workflow.
4. After counting: record receipt of the C.HASIL copy, documentation status and final reporting to the operator.

The witness UI is intentionally separate from the staff Portal. The staff Portal remains the shared workspace for operators, administrators and leadership, with Command Center as a module inside it.

**Preview-only limitations:** checklist state and report/number notes are stored in the browser's local storage on that device. Photo upload, submission to operators, live assignment data, database persistence, role-based authorization for witness accounts and operator verification are not implemented by this preview. Do not use it for operational or real election data until those integrations and access controls have been completed and tested.
