# BSNPG ONE — UX Blueprint & Wireframe

**Rancangan:** Mission Control Cockpit  
**Navigasi:** Persistent left sidebar + contextual topbar  
**Pola interaksi:** Workspace per modul (list → detail/context → action)  
**Kepadatan:** Balanced  
**Identitas:** BSNPG navy, gold, official emblem preserved

## 1. Product intent

BSNPG ONE is the operating workspace for DKI Jakarta witness operations and organizational administration. The interface must help an authorized user answer three questions quickly:

1. What needs attention now?
2. Which record, unit, region, or activity is affected?
3. What is the next permitted action for this account?

The Command Center is an executive and operational overview, not a replacement for the source modules. Every operational action remains inside the module that owns the data.

## 2. Global application architecture

### Desktop shell

```text
┌──────────────────────┬──────────────────────────────────────────────────────────┐
│ BSNPG ONE            │ Breadcrumb / current workspace       Mode   Account       │
│                      ├──────────────────────────────────────────────────────────┤
│ OPERASIONAL          │                                                          │
│  Command Center      │   Workspace canvas                 Context rail          │
│  Portal Saksi        │   ┌────────────────────────────┐    ┌──────────────────┐  │
│                      │   │ Page title + description   │    │ Related modules  │  │
│ MANAJEMEN            │   │ Primary actions            │    │ Workflow steps   │  │
│  Personel            │   ├────────────────────────────┤    │ Data/source note │  │
│  Organisasi          │   │ Filters / tabs / search    │    │ Context actions  │  │
│  BSNPG Academy       │   ├────────────────────────────┤    └──────────────────┘  │
│  Kegiatan            │   │ List / chart / editor      │                          │
│  Laporan             │   │                            │                          │
│  Dokumen             │   └────────────────────────────┘                          │
│                      │                                                          │
│ INTELLIGENCE         │                                                          │
│  AI Assistant        │                                                          │
│                      │                                                          │
│ Account / Sign out   │                                                          │
└──────────────────────┴──────────────────────────────────────────────────────────┘
```

- Sidebar remains visible on desktop, collapsible to an icon rail, and becomes a slide-in drawer on small screens.
- Topbar carries the current workspace identity, operational/demo mode, and account.
- The context rail is contextual guidance and related navigation; it does not invent data or add a second source of truth.
- Main workspace owns the module's existing CRUD, forms, filters, exports, and detail states.
- At narrow widths, the context rail moves below the primary content; tables remain horizontally scrollable and forms remain usable.

## 3. Command Center — map-first mission cockpit

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ COMMAND CENTER · DKI JAKARTA                     Data mode / last state │
│ Kesiapan dan isu yang membutuhkan perhatian                             │
├────────────┬────────────┬────────────┬────────────┬─────────────────────┤
│ Personel   │ Verifikasi │ Ditugaskan │ Check-in   │ Laporan terbuka     │
├──────────────────────────────────────────┬──────────────────────────────┤
│ PETA SITUASIONAL DKI                     │ PRIORITAS / ALERT             │
│                                          │ • Item yang perlu ditinjau    │
│   [Jakut]       [Kep. Seribu]            │ • Laporan belum selesai       │
│       [Jakpus]       [Jaktim]            │ • Akses menuju modul sumber   │
│   [Jakbar]       [Jaksel]                │                              │
│                                          │                              │
├──────────────────────────────────────────┴──────────────────────────────┤
│ Distribusi per wilayah     │ Kesiapan operasional │ Aktivitas terbaru    │
├─────────────────────────────────────────────────────────────────────────┤
│ Direktori saksi / laporan terbaru / pintasan modul                       │
└─────────────────────────────────────────────────────────────────────────┘
```

- The witness workspace uses a real OpenStreetMap geographic basemap for Jakarta, including mapped roads, water features, coastline, neighbourhoods, and place labels. Attribution to © OpenStreetMap contributors remains visible in the map UI.
- Region filters are derived from the existing witness dataset; selecting a region filters the witness register. They are not plotted as geographic markers.
- KPI values are calculated from visible data. Demo values must remain labelled SIMULASI.
- No simulated GPS, TPS coordinates, or official boundary geometry is implied.
- Main action paths: add demo registrant, export permitted report, open a record, navigate to a source module.

## 4. Portal Saksi — focused field workspace

```text
┌─────────────────────────────────────────────────────┬──────────────────────┐
│ RUANG TUGAS                                          │ STATUS PENUGASAN      │
│ Profile selector / assignment                       │ Current state         │
│                                                      │                      │
│ Location and TPS details                             │ Readiness checklist   │
│                                                      │ [ ] Guide             │
│ [Check-in]                                           │ [ ] Communication     │
│                                                      │ [ ] Assignment        │
├─────────────────────────────────────────────────────┴──────────────────────┤
│ [Buat laporan lapangan] [Panduan & dokumen]                                │
├────────────────────────────────────────────────────────────────────────────┤
│ Riwayat laporan milik profil terpilih                                       │
└────────────────────────────────────────────────────────────────────────────┘
```

Keep the field flow linear, thumb-friendly, and explicit about what is simulated. Do not claim GPS capture when it is not implemented.

## 5. Personel — directory and record workspace

```text
┌──────────────────────────────────────────────┬─────────────────────────────┐
│ PERSONEL                                     │ RECORD CONTEXT              │
│ Search · Unit filter · Status filter         │ Selected member summary     │
│                                               │ Unit / status / position    │
│ ┌─────────────────────────────────────────┐  │ Related organization unit   │
│ │ Name       Position    Unit      Status │  │ Related Academy activity    │
│ │ ...                                     │  │                             │
│ └─────────────────────────────────────────┘  │ [Open organization]         │
│ Pagination                                  │ [Open Academy]               │
│ [Add] [View] [Edit] [Delete]                 │                             │
└──────────────────────────────────────────────┴─────────────────────────────┘
```

Primary job: find a person, understand their current placement/status, then view or edit the existing member record. Preserve the members/departments queries, existing department join fallback, pagination, CRUD and authenticated access.

## 6. Organisasi — hierarchy and unit workspace

```text
┌──────────────────────────────────────────────┬─────────────────────────────┐
│ ORGANISASI                                   │ UNIT CONTEXT                │
│ [Hierarchy] [Table] [Setup]                 │ Unit name / leader           │
│ Search                                       │ Parent / member count        │
│                                              │                              │
│ Hierarchy tree or structured unit table     │ [Assign personnel]           │
│ ├─ Bureau                                    │ [Edit unit]                  │
│ │  ├─ Section                                │ [Related personnel]          │
│ │  └─ Section                                │                              │
│ └─ Additional unit                           │                              │
└──────────────────────────────────────────────┴─────────────────────────────┘
```

Use hierarchy as the default mental model; retain table and setup views for precise administration. Keep optional-column discovery, safe schema fallback, cycle-safe hierarchy logic, and existing assignments intact.

## 7. BSNPG Academy — learning operations

```text
┌──────────────────────────────────────────────┬─────────────────────────────┐
│ ACADEMY                                      │ PROGRAM CONTEXT             │
│ [Programs] [Participants] [Analytics]       │ Program summary              │
│ Search / status / date filters                │ Schedule / capacity          │
│                                              │ Participant progress         │
│ Program cards or table                       │                             │
│ Participant and evaluation records           │ [Open member directory]      │
└──────────────────────────────────────────────┴─────────────────────────────┘
```

The current schema-discovery model remains authoritative. Expose only fields actually discovered, distinguish unavailable capabilities from zero values, and keep RLS-controlled writes.

## 8. Kegiatan — activity planning workspace

```text
┌──────────────────────────────────────────────┬─────────────────────────────┐
│ KEGIATAN                                     │ ACTIVITY CONTEXT             │
│ Search · Category · Status · Date             │ Title / date / location      │
│                                              │ Current status               │
│ Activity table / schedule                    │ Linked report(s)             │
│                                              │ Related documents            │
│ [New activity] [Edit] [Delete] [Export CSV]  │ [Open report workspace]      │
└──────────────────────────────────────────────┴─────────────────────────────┘
```

## 9. Laporan — review and follow-up workspace

```text
┌──────────────────────────────────────────────┬─────────────────────────────┐
│ LAPORAN                                      │ REVIEW CONTEXT               │
│ Search · Category · Status · Date             │ Report summary               │
│                                              │ Review state                 │
│ Draft → Ditinjau → Final                     │ Related activity             │
│ Report list / editor                         │ Related documents            │
│ [New] [Edit] [Delete] [Export CSV]           │ [Open activity]              │
└──────────────────────────────────────────────┴─────────────────────────────┘
```

Do not add approval states or permissions beyond those already implemented. Existing status values remain unchanged.

## 10. Dokumen — repository workspace

```text
┌──────────────────────────────────────────────┬─────────────────────────────┐
│ DOKUMEN                                      │ FILE CONTEXT                 │
│ Search · Category                            │ Title / category             │
│                                              │ Metadata / file information  │
│ Document list                                │ Storage availability         │
│                                              │                              │
│ [Upload] [Download signed URL] [Delete]      │ [Open related report]        │
└──────────────────────────────────────────────┴─────────────────────────────┘
```

Keep Storage bucket, signed URL expiry, metadata operations and existing authorization rules. Never display a file as available unless the stored record supports it.

## 11. AI Assistant — intelligence workspace

```text
┌─────────────────────────────────────────────────────┬──────────────────────┐
│ CONVERSATION                                         │ KNOWLEDGE CONTEXT     │
│ Session / engine status                              │ Supported modules     │
│                                                     │ Data access caveat    │
│ User and assistant messages                          │ Suggested questions   │
│                                                     │                      │
│ Prompt composer                                      │ Provider status       │
│ [Send]                                                │                      │
└─────────────────────────────────────────────────────┴──────────────────────┘
```

Preserve the current assistant API, provider fallback chain, message handling, Markdown renderer and access constraints. The UI must reflect the engine status returned by the server rather than claiming a provider is active by assumption.

## 12. Cross-module workflow links

- Personel ↔ Organisasi ↔ Academy
- Kegiatan ↔ Laporan ↔ Dokumen
- Command Center → source modules for action and record verification
- Portal Saksi → Dokumen for guidance and Laporan for field reporting
- AI Assistant → read-oriented analysis across supported modules

## 13. Data, security and implementation guardrails

- No changes to Supabase schema, migrations, RLS, auth claims, session cookies, API routes, storage policy, or provider selection.
- The preview deployment uses the signed demo session only and placeholder Supabase public configuration; it must not be given production Supabase credentials.
- Demo session and browser-local data stay clearly labelled. Never mix demo records with integrated records.
- Do not add a service-role key to client code.
- No fabricated location coordinates, GPS collection, TPS markers, operational incident data, or live KPIs.
- Preserve all existing CRUD, validation, error handling, filtering, pagination, CSV export, signed URL and fallback behaviours.
- Rollout is preview → functional review → visual review → explicit approval → production promotion. This branch is not merged into the production branch by this work.


## 10. Visual direction — light institutional workspace

The application uses a light-first visual system. The canvas is a quiet paper white, module surfaces are white, separators are cool grey, and primary text is charcoal/navy. BSNPG navy anchors navigation and hierarchy; gold is reserved for selected states, key emphasis, and small brand details.

The visual language is editorial and operational rather than decorative:
- Use clear title, section, and data hierarchy with deliberate whitespace.
- Prefer fine separators and restrained borders over repeated elevated cards.
- Keep each module's page structure specific to the work it supports.
- Avoid decorative gradients, glass effects, excessive pills, icon-emoji, and generic KPI-card walls.
- Preserve the official BSNPG emblem and its original proportions.

### Jakarta map source and data integrity

The witness workspace's basemap is OpenStreetMap (Mapnik). The map is navigable and displays real geographic features. The interface credits © OpenStreetMap contributors and links users to the full map.

Administrative kelurahan polygons for all six Jakarta municipalities are loaded from the DKI Jakarta Government GIS layer `Batas Administrasi Kelurahan DKI Jakarta` (FeatureServer layer 85). The source uses the abbreviated municipality attribute `KAB.ADM.KEP.SERIBU` for Kepulauan Seribu; the application normalizes this value to the same regional label used by the witness register. Geometry is served through an authenticated same-origin BSNPG ONE route so the browser does not depend on cross-origin GIS requests. Clicking a kelurahan polygon selects its parent administrative city and filters the witness register. The adjacent regional register shows demo witness totals, active witness counts, and unresolved demo reports; polygon highlighting follows the selected city.\n\nDemo witness records do not contain validated latitude/longitude for individual witnesses or TPS locations. Therefore, the application does not fabricate witness/TPS markers. The selected polygons represent administrative areas, not individual witness locations.


## 11. Finalized input experience (prototype phase)

All module entry forms follow a shared three-stage pattern: **data utama → detail/konteks → periksa dan simpan**. The shared guided form component is implemented in `app/input-flow.tsx`; field validation, clear required/optional markers, mobile layout, review summary, and save confirmation are consistent between modules.

Current flows:
- **Personel:** identity and position → bureau/section/region/status → review. Profiles can be added and edited.
- **Organisasi:** choose bureau, section, or support unit → select parent when a section is added → review.
- **Academy:** program identity/type/status → date, capacity, and progress → review. Programs can be added and edited.
- **Kegiatan:** name/category → schedule, location, and purpose → review.
- **Laporan:** title/category/priority/date → reporter, region, optional TPS, factual narrative → review. Status can be advanced from the report list.
- **Dokumen:** title/category → description and optional file reference name → review. In this phase the file content is not uploaded or stored.
- **Pendaftaran saksi:** identity/contact → administrative city selection plus free-text kecamatan/kelurahan → optional TPS → review. Locality fields remain text until a complete authoritative master wilayah is selected; partial demo witness records are not presented as a complete list.
- **Laporan lapangan:** category/priority → factual description and optional attachment name → review.

### Prototype data lifecycle

The prototype uses synthetic records and local browser storage only. Personel, units, Academy programs, activities, reports, and document metadata persist between module visits in the same browser. Witness and field-report records continue to use their existing versioned local demo store. This is not a shared multi-user database and is not an operational record system.

The prototype phase intentionally makes no Supabase schema, RLS, authentication, Storage, provider, or operational API changes. See `docs/BSNPG-ONE-INPUT-WORKFLOWS.md` for the field-by-field workflow, required fields, status defaults, and the boundary between prototype behavior and later integration.


## 11. Pusat Input Data — urutan pengisian

The application provides a dedicated **Pusat Input Data** route at `/input-data` as the starting point for data-entry work. It is a workflow guide and navigation hub; it does not write records itself.

Recommended order:
1. **Organisasi** — define bureaus, sections, and support units first.
2. **Personel** — register identity and assign the person to an existing unit and region.
3. **BSNPG Academy** — optionally define training programs, schedules, and capacity.
4. **Pendaftaran saksi** — capture identity and administrative area. The initial status is *Perlu verifikasi*; TPS assignment is a later action after verification.
5. **Kegiatan** — register the activity identity, category, schedule, location, and purpose.
6. **Laporan** — classify the report, set priority, record reporter/location context, and provide a factual narrative.
7. **Dokumen** — register metadata and a file reference for the document repository.

### Guided form contract

- Forms follow a consistent **Identitas → Rincian → Periksa → Simpan** pattern. Modules may use fewer stages when the record is simpler.
- Required fields are validated before moving to the next stage. The user can return to earlier stages to correct information.
- The final review summarizes the entered values before a record is committed to the demo collection.
- Closing a form after entering data prompts the user before discarding unsaved input.
- Demo collections persist in browser local storage for the current browser/profile. They are not shared across devices and are not sent to Supabase.
- Optional or future-stage information is left empty rather than fabricated. In particular, a witness may be registered before a TPS is assigned; field coordinates are not invented.
- The preview smoke suite exercises the input hub, create flows across modules, local persistence after reload, and the unsaved-input discard guard.
