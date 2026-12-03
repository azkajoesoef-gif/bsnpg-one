# BSNPG ONE — Design System & Full Product Redesign

**Status:** Approved blueprint · phased implementation in progress  
**Direction:** Hybrid Command Experience  
**Brand:** Preserve official BSNPG DKI Jakarta emblem and navy–gold identity  
**Density:** Balanced — operationally informative without visual crowding

## Implementation status · 3 December 2026

The first visual migration is available on the review branch `redesign/admin-workspaces-phase-1` and is not deployed to production.

| Area | Current implementation |
|---|---|
| Shared application shell | Responsive desktop sidebar and mobile drawer; grouped navigation for Operasional, Manajemen, and Intelligence |
| Login and access screen | New navy–gold split layout and shared form styling; authentication actions remain unchanged |
| Personel | Shared page header, metrics, filters, status badges, desktop table, and mobile record cards |
| Organisasi | Shared metrics and controls; responsive unit list; existing chart/setup and CRUD flows retained |
| BSNPG Academy | Shared header, section tabs, metric cards, status badges, and program actions |
| Kegiatan, Laporan, Dokumen | Integrated workspace already uses shared UI; demo workspace migrated to the same visual components |
| Command Center and Portal Saksi | Existing WitnessWorkspace and common shell retained |
| AI Assistant | Existing conversation/context layout retained to protect provider and answer-rendering behaviour |

**Latest CI:** `npm ci`, `npm run lint`, and `npm run build` passed on the review branch.  
**Review:** [PR #4 — Administration workspace redesign](https://github.com/azkajoesoef-gif/bsnpg-one/pull/4)  
**Production:** No redesign changes have been deployed.

### Remaining quality gates
- Review the actual desktop, tablet, and mobile rendering in a browser.
- Exercise create/edit/delete, filters, pagination, tabs, dialogs, and exports under both demo and integrated accounts.
- Confirm the demo/production data boundary and account permissions remain unchanged.
- Audit remaining compatibility CSS and the legacy dashboard component before removing any transitional code.
- Only merge and deploy after visual and functional review.

## 1. Product design intent

BSNPG ONE should feel like one coherent enterprise operations platform, not a collection of separately styled modules. The experience combines a command-oriented overview for leadership, efficient administrative workspaces, a mobile-first field interface, and a permission-aware AI workspace.

The official emblem must be displayed as supplied: do not redraw, crop, recolour, distort, or generate a replacement mark.

### Experience principles
1. One platform, one shell. Every authenticated module uses the same header, navigation model, content container, and account controls.
2. Data before decoration. Every chart, progress indicator, badge, and KPI must represent a real value or be clearly labelled as a simulation.
3. Clear hierarchy. Page title and primary action first; filters and metrics next; operational content after that.
4. Progressive disclosure. Secondary guidance and advanced filters collapse until needed.
5. Responsive by intent. Desktop prioritises overview and dense work; mobile prioritises the current task and touch-friendly actions.
6. Consistent interaction. Status, action, form, table, and confirmation patterns behave identically across modules.
7. Honest demo semantics. Synthetic data, simulated GPS, demo check-ins, and demo AI context remain explicitly labelled.

## 2. Visual identity

### Core palette

| Token | Hex | Intended use |
|---|---:|---|
| Navy 950 | #0D1B33 | Primary dark surfaces, command hero |
| Navy 900 | #10213D | Brand primary, buttons, active navigation |
| Navy 800 | #193456 | Hover and secondary dark surfaces |
| Gold 600 | #B8912B | Brand accent and selected highlights |
| Gold 400 | #D7B653 | Small highlights on dark surfaces |
| Gold 050 | #FBF7E9 | Soft accent surface |
| Canvas | #F4F6FA | Application background |
| Surface | #FFFFFF | Cards, dialogs, tables |
| Surface muted | #F8FAFC | Table headers and subtle inset panels |
| Border | #E3E8EF | Dividers and outlines |
| Text primary | #17243A | Main copy and headings |
| Text secondary | #617086 | Descriptions and metadata |
| Text muted | #8995A6 | Timestamps and tertiary information |

Neutral surfaces should dominate. Navy is the structural colour. Gold is a restrained accent, not a fill colour for every button or card. Keep the official logo colours intact.

### Semantic status palette

| Meaning | Foreground | Background |
|---|---|---|
| Success / Selesai / Aktif | #166534 | #ECFDF3 |
| Information / Diterima / Terverifikasi | #075985 | #EFF8FF |
| Attention / Ditinjau | #92400E | #FFFAEB |
| Needs information | #9A3412 | #FFF4ED |
| In progress / Ditindaklanjuti | #6B21A8 | #F5F0FF |
| Neutral / Draft / Belum ditentukan | #475569 | #F1F5F9 |
| Destructive / Error | #B42318 | #FEF3F2 |

Status always shows readable text; colour is a secondary cue. Keep the same mapping in dashboard summaries, tables, report cards, details, and filters.

### Typography

Use the already configured Geist Sans for product UI and Geist Mono only for IDs, reference codes, and technical values.

| Style | Desktop | Mobile | Weight |
|---|---:|---:|---|
| Page title | 28–32 px | 24–28 px | 700 |
| Section title | 18–20 px | 17–18 px | 650–700 |
| Card title | 14–16 px | 14–15 px | 600 |
| Body | 14 px | 14 px | 400 |
| Supporting copy | 12–13 px | 12–13 px | 400 |
| Eyebrow / label | 10–11 px | 10–11 px | 650, tracked |

Avoid uppercase for full sentences and long headings. Eyebrows are short labels only.

### Spacing, shape, and elevation

- Spacing scale: 4, 8, 12, 16, 20, 24, 32, 40, 48 px.
- Card radius: 14–18 px.
- Input and button radius: 9–11 px.
- Large hero radius: 20–24 px.
- Borders: 1 px solid Border.
- Default card shadow: very subtle; stronger shadow only for overlays and elevated menus.
- Standard content gap: 16–20 px.
- Avoid decorative gradients. Use progress bars only for actual measurable progress.

## 3. Shared application shell

### Header

One shared header for every authenticated route:
- Left: mobile menu trigger (mobile only), official logo, BSNPG ONE name.
- Centre/right: compact environment indicator (MODE UJI / MODE TERINTEGRASI).
- Right: current account and sign-out.
- No repeated links such as “Kembali ke Command Center” or “Lihat Portal Saksi” in the header when the same destinations exist in navigation.
- Header height target: 64–72 px desktop, 56–64 px mobile.

### Desktop navigation
- Expanded width: 240–252 px.
- Collapsed width: 68–76 px.
- Expanded state shows icon and label; collapsed state shows icons with tooltip and accessible labels.
- Active module uses a restrained navy surface and white text.
- Navigation groups: Operasional (Command Center, Portal Saksi), Manajemen (Personel, Organisasi, Academy, Kegiatan, Laporan, Dokumen), Intelligence (AI Assistant).

### Mobile navigation

Use a left-side drawer opened by a hamburger. Do not show the desktop sidebar or a persistent horizontal row of all modules.

- Width approximately 280–320 px, maximum 86vw.
- Visible close button and dismissible backdrop.
- Current route clearly highlighted.
- Drawer closes when a destination is selected.
- Drawer remains scrollable on short screens.
- Important controls have a minimum 44 px touch target.

### Content frame
- Maximum content width: approximately 1,600 px.
- Desktop outer padding: 24–32 px; tablet: 20–24 px; mobile: 14–16 px.
- Use min-width: 0 in grid children to prevent overflow.
- Shared page pattern: breadcrumb where useful; title, description and primary action; optional disclosure; filter/search; compact KPI if useful; main content; pagination/footer metadata.
- The shared shell must render exactly once. Remove legacy module headers/sidebars as modules migrate; do not rely on CSS suppression hacks as the long-term architecture.

## 4. Component system

### Buttons
- Primary: navy fill, white text.
- Secondary: white fill, border.
- Tertiary/Ghost: low-frequency toolbar action.
- Danger: restrained red outline/fill.
- Icon button: compact row action; tooltip and accessible label required.
- Standard height 40–44 px; compact 34–36 px; mobile primary actions at least 44 px.
- Frequent/important actions retain text labels. Icon-only actions require tooltip and aria-label.
- Destructive actions always confirm and show success/failure feedback.

### KPI cards
- Compact card with label, value, and optional comparison/context.
- No ornamental progress strip.
- Four columns on wide desktop, two columns on mobile where readable.
- KPI is clickable only if it navigates to a meaningful filtered view.
- If unavailable, show “—” and a short reason instead of zero.

### Status badges
- Pill with text and semantic foreground/background.
- Same mapping everywhere.
- Never use colour without a readable status label.

### Tables and lists
- Toolbar directly above table: search, filters, export, create action.
- Row height target 52–60 px.
- IDs and timestamps use muted/mono styling.
- Row actions align consistently at the far right.
- Mobile uses stacked record cards or a deliberate high-priority subset; never force a wide desktop table into a narrow viewport.
- Include loading skeleton, empty state, error state, and pagination state.

### Forms and dialogs
- Visible label above every field.
- Controlled vocabulary uses select/autocomplete sourced from master data.
- Required fields are explicit and related fields are grouped.
- Dialog on desktop; full-screen or bottom sheet on narrow mobile for long forms.
- Sticky footer actions for long forms.
- Preserve unsaved input when validation fails.

### Charts and feedback
- Every chart states metric, period, and source, and includes a readable legend/text summary.
- Empty/unavailable states must not render fake data.
- Standardise success toast, inline validation, page error, empty state, skeleton loading, confirmation dialog, and disabled/loading button states.

## 5. Module-by-module redesign

### 5.1 Command Center Saksi (/)
Purpose: executive and operational overview for BSNPG DKI Jakarta.

Desktop structure:
1. Page heading, subtitle, and data freshness/mode.
2. Compact collapsible panel “Alur kerja & prinsip pemantauan”, closed by default.
3. One navy command summary with a concise statement and only the two most important summary figures.
4. Four compact KPIs: terverifikasi, ditugaskan, aktif/check-in, laporan terbuka.
5. Main 12-column grid: 7 columns for distribution by city/area, 5 columns for operational readiness with real numerator/denominator.
6. Latest field reports with priority/status, plus recent operational activity/timeline.
7. Compact module launcher as secondary navigation, not a competing hero.
8. Witness registry with search, status and region filters.

Mobile: header/drawer; compact heading; 2×2 KPIs (one column only on extremely narrow devices); distribution/readiness stacked; reports as cards; witness registry as cards with a clear detail action.

All figures must use the same witness/report dataset as the relevant list/detail views. Mark demo values explicitly. Never label simulated data as official readiness.

### 5.2 Portal Saksi Lapangan (/portal-saksi)
Purpose: a field user's task workspace, not an administrative dashboard.

Layout:
1. Page title and selected profile identity.
2. Prominent task status badge.
3. Assignment card: city, district, village, TPS (or “Belum ditetapkan”), coordinator, last check-in.
4. Preparation checklist with progress count.
5. One dominant check-in action with confirmation/feedback.
6. Report submission action and recent reports for the selected profile.
7. Help/safety notes in a collapsible disclosure.

Mobile: single-column, thumb-friendly controls, sticky bottom action only while relevant. Avoid admin shortcuts and duplicated header navigation.

### 5.3 Personel (/personel)
Purpose: searchable directory and personnel record administration.

Layout:
- Title and “Tambah personel” primary action.
- Four compact KPIs: total, active, needs verification, inactive/leave.
- Toolbar: search by name/ID/position, bureau/section filter, status filter, export where permitted.
- Desktop table: ID, person, position, bureau/section, permission-aware contact, status, last update, actions.
- Person detail opens a side panel/drawer; form opens a dialog or dedicated page.
- Mobile becomes stacked personnel cards with status and a clear detail affordance.

Avoid huge KPI cards, unlabelled row actions, and exposing personal contact details to demo or unauthorised accounts.

### 5.4 Organisasi (/organisasi)
Purpose: maintain units, hierarchy, leadership assignments, and member placement.

Top-level tabs: Struktur, Daftar Unit, Penempatan Personel, Pengaturan (only if supported by current permissions).

Structure view:
- Clear top-down organization tree.
- Search by bureau/section.
- Expand/collapse each branch.
- Selecting a unit reveals a detail panel with description, leader, members, parent, and actions.

Unit list view:
- Compact KPIs: units, sections, assigned members, and vacant/unspecified lead roles only when verifiable.
- Search and filters.
- Table with unit, parent, leader, member count, status, actions.

Mobile: hierarchy becomes nested accordion; avoid miniature charts with tiny labels. Clearly distinguish configured prototype structure from an officially ratified structure. Do not invent leadership names or legal status.

### 5.5 BSNPG Academy (/academy)
Purpose: learning operations and capacity development.

Top-level navigation: Overview, Program, Peserta, Materi, Sertifikat, Evaluasi, Analytics (only display submodules supported by permissions/data).

Overview:
- Program count, registered participants, sessions in progress, completion rate.
- Upcoming programs, recent program activity, status distribution.

Program workspace:
- List/grid toggle.
- Filters by status, date, program type.
- Program card/table: title, date, enrolment/capacity, status, progress.
- Program detail contains overview, participants, materials, linked records, certificate/evaluation context.

Mobile: program cards first; forms and participant records use stacked layouts.

### 5.6 Kegiatan (/kegiatan)
Purpose: activity planning, execution, and completion.

Layout:
- Heading and compact “Tambah kegiatan” action.
- Optional tabs: Daftar kegiatan / Kalender (calendar only if data model supports reliable dates).
- Search, category, status, date filters.
- Desktop table: activity, category, date, location, status, owner/creator when available, actions.
- Activity detail panel for summary and related reports.
- Row actions: edit, mark complete (check icon with tooltip), delete (trash icon with confirmation).
- Category select comes from central master data.

Mobile: activity cards with title/date/status first; actions in a compact overflow menu or labelled button row.

### 5.7 Pusat Laporan (/laporan)
Purpose: intake, triage, tracking, and closure of field/administrative reports.

Layout:
- Heading and small export control in top action area.
- KPI tiles: total, open, needs information, closed.
- Toolbar: search, status, priority, category, region, date range.
- Default sort: highest priority and oldest unresolved first, but only when timestamp/priority semantics support it.
- Main queue: ID, category/title, location/TPS, permission-aware reporter, priority, status, age, assigned owner when available.
- Detail panel: narrative, status-change timeline, attachments, related witness/activity, next action.
- Status badge palette consistent and labelled.

Mobile: prioritised report cards with status, priority, title, location and “Lihat detail”; compact export stays in heading toolbar.

### 5.8 Repositori Dokumen (/dokumen)
Purpose: controlled document discovery and file management.

Layout:
- Heading and “Upload dokumen” action.
- Search and filters: category, file type, date, owner/department if available.
- Grouped list/table: file icon/type, title, category, description, upload date, size, owner/department, actions.
- Detail/preview panel with metadata and version history only if versioning exists.
- Actions: preview/download, edit metadata, delete with confirmation.
- Explain upload constraints and supported formats in the upload flow.

Mobile: file-list cards; no oversized full-width export button.

### 5.9 AI Assistant (/ai-assistant)
Purpose: a trustworthy operational assistant grounded in the current user's data permissions.

Desktop:
- Conversation takes approximately two-thirds width.
- Context/capabilities panel takes one-third and can collapse.
- Header states active engine/provider and data scope without exposing keys.
- Suggested prompts grouped by Personel, Organisasi, Kegiatan, Laporan, Dokumen.
- Clear user/assistant separation and readable Markdown.
- Composer stays visible at bottom of conversation.
- Source note clarifies whether answer used database context, synthetic demo data, or general knowledge.

Mobile: single-column conversation, context panel becomes collapsible sheet, composer remains easy to reach.

Do not imply live web search or database access when unavailable. Keep demo context isolated and labelled.

### 5.10 Login and access states
- Brand-focused login card with official emblem, clear account and password fields.
- Demo credentials appear only when demo login is enabled.
- Distinguish demo access from integrated accounts.
- Error messages must not reveal internal authentication details.
- No sign-up flow unless explicitly authorised.

## 6. Responsive behaviour

| Viewport | Shell | Content |
|---|---|---|
| Small mobile (<360 px) | Drawer | One column; compact type |
| Mobile (360–639 px) | Drawer | KPI 2 columns where readable; record cards |
| Tablet (640–1023 px) | Drawer/compact nav | Two-column sections; adaptive tables |
| Desktop (1024–1439 px) | Collapsible sidebar | Balanced 12-column grid |
| Wide desktop (≥1440 px) | Expand/collapse sidebar | Max-width content; controlled line length |

Avoid page-level horizontal overflow. Wide tables may scroll inside their own container only.

## 7. Module data and state rules

- One master-data source for activity, report, document categories, statuses, and priorities.
- Database remains the source of truth for integrated accounts.
- Demo accounts remain isolated from production database writes unless explicitly implemented and authorised.
- Keep synthetic records visibly marked and separate from real records.
- Never calculate a dashboard KPI from a different dataset than the list/detail view it represents.
- If a field is missing or permission-denied, show an unavailable state rather than fabricating a value.
- Every visible action must work and provide feedback.
- Export must respect visible filters and remain safe against CSV formula injection.

## 8. Implementation architecture

### Shared UI foundation
Create/standardise shared components under components/ui (or the repository's agreed location):
- AppShell
- AppHeader
- DesktopSidebar
- MobileNavDrawer
- PageHeader
- SectionCard
- MetricCard
- StatusBadge
- SearchFilterBar
- DataTable
- RecordCard
- EmptyState
- LoadingState
- ErrorState
- ConfirmDialog
- FormField
- ActionIconButton

Use central theme variables in app/globals.css or a dedicated theme file. Avoid scattering raw hex values across feature components.

### Route and shell consolidation

Repository inspection found:
- / and /portal-saksi both use WitnessWorkspace with different initial modes.
- Personel, Organisasi, and Academy wrap their manager components in UnifiedModuleFrame.
- Kegiatan, Laporan, Dokumen, and AI Assistant use PrototypePage plus UnifiedModuleFrame.
- Manager components still contain legacy shell markup hidden by CSS in globals.css.
- DashboardClient contains another legacy dashboard shell.

The redesign should preserve server actions, Supabase queries, schema assumptions, permission checks, demo isolation, and AI provider logic while consolidating the visual shell. Do not remove or bypass security code as part of styling.

## 9. Delivery sequence

### Phase 1 — Foundation
- Approve tokens and component variants.
- Consolidate shared shell and responsive navigation.
- Add reusable page header, card, KPI, badge, button, form, table, and state components.
- Remove duplicated/hidden legacy navigation as each module migrates.

### Phase 2 — High-visibility modules
1. Command Center.
2. Portal Saksi Lapangan.
3. Personel.
4. Organisasi.

### Phase 3 — Administration and intelligence
5. Academy.
6. Kegiatan.
7. Laporan.
8. Dokumen.
9. AI Assistant.
10. Login and access states.

### Phase 4 — Quality assurance
- Desktop, tablet, and mobile review.
- Keyboard/focus and screen-reader labels.
- Empty, loading, error, and permission-denied states.
- Demo-account isolation and integrated-account access.
- Verify filters, forms, edit/delete/complete actions, CSV export, file upload/download, and AI source labels.
- Run lint, TypeScript, production build, and controlled Railway deployment after checks pass.

## 10. Acceptance criteria

- Every authenticated module uses one shared application shell.
- Desktop sidebar collapses; mobile navigation is drawer-based.
- No duplicate page navigation remains in headers.
- Page title/action/filter hierarchy is consistent.
- KPI cards are compact, factual, and useful.
- Status colours and labels are consistent across the product.
- Forms use controlled categories where a master list exists.
- Mobile pages do not create page-level horizontal scrolling.
- Existing business logic, access controls, and integrations remain intact.
- Demo/synthetic information is never presented as official or live data.
- Every visible action works and gives feedback.


---

# Addendum · National Command Center v2

**Approved direction:** Concept B — National Command Center  
**Information density:** Balanced  
**Brand:** Preserve the official BSNPG emblem and navy–gold identity  
**Scope:** All application modules, including the field witness portal and AI Assistant

## Visual system

The second redesign moves the authenticated application to a layered dark command-centre environment:

- **Canvas:** deep navy `#071426` with restrained radial lighting.
- **Navigation:** midnight navy surfaces, muted blue-grey labels, and a gold active-state rail.
- **Surfaces:** raised navy panels `#10243D` and `#162F4D`, with blue-grey borders `#29415F`.
- **Accent:** official gold family `#B8912B`, `#C9A64A`, and `#D7B653`; gold is reserved for primary actions, active navigation, and key labels.
- **Typography:** Geist, high contrast for page titles and numeric indicators, quieter metadata.
- **Semantic states:** green for success, blue for information, gold for attention, red for critical/error, and violet for assigned/follow-up states. Semantic colours use dark surfaces with bright text for contrast.
- **Density:** balanced KPI cards, clear page hierarchy, visible filters/actions, and responsive card/table behaviour.

## Module coverage

The shared shell and global visual tokens apply to:

1. Command Center and legacy monitoring alias.
2. Portal Saksi Lapangan (mobile-first task/check-in/report workspace).
3. Personel.
4. Organisasi, including hierarchy/chart/setup.
5. BSNPG Academy, including programs, participants, learning materials, analytics, evaluation, and certificates.
6. Kegiatan.
7. Laporan.
8. Dokumen.
9. AI Assistant, including conversation, suggestions, provider status, and security/source context.
10. Login and access/permission states.

The official emblem source asset remains unchanged.

## Implementation boundaries

This is a presentation-layer redesign. Do not change the following as part of the theme implementation:

- Supabase schema, migrations, RLS policies, queries, or storage buckets.
- Session verification, login/sign-out actions, demo-session rules, or route guards.
- API contracts, server actions, AI routing/provider selection, model keys, or prompt/security controls.
- Existing CRUD, validation, filters, pagination, exports, and file upload/download behaviour.

Dark theme compatibility selectors are a temporary bridge for feature markup that has not yet been converted to shared primitives. Migrate modules progressively and remove compatibility selectors only after browser QA confirms parity.

## V2 quality gates

- Validate login, Command Center, Portal Saksi, Personel, Organisasi, Academy, Kegiatan, Laporan, Dokumen, and AI Assistant at desktop, tablet, and mobile widths.
- Confirm that text, semantic badges, inputs, tables, dialogs, menus, and disabled/loading/error states remain legible in dark surfaces.
- Verify all navigation destinations and visible actions; confirm no page-level horizontal overflow on mobile.
- Run CI install, lint, and production build.
- Verify demo isolation and integrated-account access remain unchanged.
- Verify the Railway production deployment and retain rollback capability.
