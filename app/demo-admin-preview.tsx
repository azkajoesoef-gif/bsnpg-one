"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { organizationBureaus, additionalOrganizationUnits, coreLeadershipPositions } from "@/lib/organization-structure";
import { demoPersonel, demoTrainingPrograms, demoSeedVersion } from "@/lib/demo-dataset";

type PreviewModule = "personel" | "organisasi" | "academy";

const moduleCopy: Record<PreviewModule, { eyebrow: string; title: string; description: string; action: string }> = {
  personel: {
    eyebrow: "PEOPLE OPERATIONS",
    title: "Direktori Personel",
    description: "Telusuri profil, penempatan unit, jabatan, dan status administrasi dari satu ruang kerja.",
    action: "Direktori personel",
  },
  organisasi: {
    eyebrow: "ORGANIZATION DESIGN",
    title: "Struktur Organisasi",
    description: "Jelajahi hierarki biro dan bagian, serta komposisi personel pada konfigurasi contoh.",
    action: "Peta organisasi",
  },
  academy: {
    eyebrow: "LEARNING OPERATIONS",
    title: "BSNPG Academy",
    description: "Kelola katalog program dan pantau progres pelatihan dari ruang kerja pembelajaran.",
    action: "Program pembelajaran",
  },
};

function Stat({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <article className="demo-workspace-stat">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}

function StatusPill({ value }: { value: string }) {
  const state = value === "Aktif" || value === "Berlangsung" || value === "Selesai"
    ? "is-positive"
    : value === "Perlu verifikasi" || value === "Pendaftaran"
      ? "is-attention"
      : "is-neutral";
  return <span className={"demo-status-pill " + state}>{value}</span>;
}

function WorkspacePanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="demo-workspace-panel">
      <div className="demo-workspace-panel-heading">{title}</div>
      {children}
    </section>
  );
}

export function DemoAdminPreview({ module }: { module: PreviewModule }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("Semua status");
  const [page, setPage] = useState(1);
  const [selectedPersonId, setSelectedPersonId] = useState(demoPersonel[0]?.id ?? "");
  const [selectedBureauIndex, setSelectedBureauIndex] = useState<number | null>(0);
  const [selectedProgramId, setSelectedProgramId] = useState(demoTrainingPrograms[0]?.id ?? "");
  const pageSize = 10;

  const people = useMemo(() => demoPersonel.filter((person) => {
    const query = search.trim().toLocaleLowerCase("id-ID");
    const matchesQuery = !query || [
      person.id, person.name, person.position, person.unit, person.section, person.region, person.email,
    ].join(" ").toLocaleLowerCase("id-ID").includes(query);
    return matchesQuery && (status === "Semua status" || person.status === status);
  }), [search, status]);

  const programs = useMemo(() => demoTrainingPrograms.filter((program) => {
    const query = search.trim().toLocaleLowerCase("id-ID");
    const matchesQuery = !query || [program.id, program.title, program.type, program.date]
      .join(" ").toLocaleLowerCase("id-ID").includes(query);
    return matchesQuery && (status === "Semua status" || program.status === status);
  }), [search, status]);

  const selectedPerson = people.find((person) => person.id === selectedPersonId)
    ?? demoPersonel.find((person) => person.id === selectedPersonId)
    ?? people[0];
  const selectedBureau = selectedBureauIndex === null ? null : organizationBureaus[selectedBureauIndex];
  const selectedBureauPeople = selectedBureau
    ? demoPersonel.filter((person) => person.unit === selectedBureau.name)
    : [];
  const selectedProgram = programs.find((program) => program.id === selectedProgramId)
    ?? demoTrainingPrograms.find((program) => program.id === selectedProgramId)
    ?? programs[0];

  const statusCounts = {
    active: demoPersonel.filter((person) => person.status === "Aktif").length,
    review: demoPersonel.filter((person) => person.status === "Perlu verifikasi").length,
    inactive: demoPersonel.filter((person) => person.status === "Cuti" || person.status === "Nonaktif").length,
  };
  const participants = demoTrainingPrograms.reduce((sum, program) => sum + program.people, 0);
  const progress = demoTrainingPrograms.length
    ? Math.round(demoTrainingPrograms.reduce((sum, program) => sum + program.progress, 0) / demoTrainingPrograms.length)
    : 0;

  const bureauCount = organizationBureaus.length;
  const sectionCount = organizationBureaus.reduce((sum, bureau) => sum + bureau.sections.length, 0);
  const pageCount = Math.max(1, Math.ceil(people.length / pageSize));
  const visiblePeople = people.slice((page - 1) * pageSize, page * pageSize);

  function resetFilters() {
    setSearch("");
    setStatus("Semua status");
    setPage(1);
  }

  const copy = moduleCopy[module];

  return (
    <div className="demo-workspace-root">
      <header className="demo-workspace-header">
        <div>
          <span className="demo-workspace-eyebrow">{copy.eyebrow} · DATASET {demoSeedVersion}</span>
          <h1>{copy.title}</h1>
          <p>{copy.description}</p>
        </div>
        <span className="demo-workspace-header-mark">BSNPG <b>ONE</b></span>
      </header>

      <div className="demo-workspace-notice" role="status">
        <strong>PREVIEW · DATA SINTETIS</strong>
        <span>Seluruh nama, jabatan, dan status adalah data contoh. Perubahan tidak terhubung ke database organisasi.</span>
      </div>

      {module === "personel" && (
        <>
          <section className="demo-workspace-stats">
            <Stat label="Seluruh profil" value={String(demoPersonel.length)} detail="Direktori sintetis" />
            <Stat label="Aktif" value={String(statusCounts.active)} detail="Status pada dataset" />
            <Stat label="Perlu verifikasi" value={String(statusCounts.review)} detail="Pemeriksaan administratif" />
            <Stat label="Cuti / nonaktif" value={String(statusCounts.inactive)} detail="Status lainnya" />
          </section>

          <div className="demo-workspace-split">
            <WorkspacePanel title="DIRECTORY · DAFTAR PERSONEL">
              <div className="demo-workspace-toolbar">
                <input
                  type="search"
                  value={search}
                  onChange={(event) => { setSearch(event.target.value); setPage(1); }}
                  placeholder="Cari nama, ID, jabatan, bagian, wilayah…"
                  aria-label="Cari personel"
                />
                <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Filter status personel">
                  <option>Semua status</option><option>Aktif</option><option>Perlu verifikasi</option><option>Cuti</option><option>Nonaktif</option>
                </select>
                {(search || status !== "Semua status") && <button type="button" onClick={resetFilters}>Reset</button>}
              </div>
              <div className="demo-personnel-list">
                {visiblePeople.map((person) => (
                  <button type="button" key={person.id} onClick={() => setSelectedPersonId(person.id)} className={"demo-personnel-row" + (selectedPerson?.id === person.id ? " is-selected" : "")}>
                    <span className="demo-personnel-avatar">{person.name.split(" ").slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span>
                    <span className="demo-personnel-main">
                      <strong>{person.name}</strong>
                      <small>{person.position} · {person.unit}</small>
                    </span>
                    <StatusPill value={person.status} />
                    <span className="demo-row-chevron" aria-hidden="true">›</span>
                  </button>
                ))}
                {visiblePeople.length === 0 && <div className="demo-workspace-empty">Tidak ada profil yang cocok dengan filter.</div>}
              </div>
              <div className="demo-workspace-pagination">
                <span>{people.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, people.length)} dari {people.length} profil</span>
                <div>
                  <button type="button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>‹</button>
                  <strong>{page}/{pageCount}</strong>
                  <button type="button" disabled={page >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))}>›</button>
                </div>
              </div>
            </WorkspacePanel>

            <WorkspacePanel title="RECORD CONTEXT · PROFIL TERPILIH">
              {selectedPerson ? (
                <div className="demo-record-context">
                  <div className="demo-profile-heading">
                    <span className="demo-personnel-avatar is-large">{selectedPerson.name.split(" ").slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span>
                    <div><h2>{selectedPerson.name}</h2><p>{selectedPerson.position}</p></div>
                  </div>
                  <StatusPill value={selectedPerson.status} />
                  <dl className="demo-record-fields">
                    <div><dt>ID Personel</dt><dd>{selectedPerson.id}</dd></div>
                    <div><dt>Biro</dt><dd>{selectedPerson.unit}</dd></div>
                    <div><dt>Bagian</dt><dd>{selectedPerson.section}</dd></div>
                    <div><dt>Wilayah</dt><dd>{selectedPerson.region}</dd></div>
                    <div><dt>Email</dt><dd>{selectedPerson.email}</dd></div>
                  </dl>
                  <div className="demo-context-links">
                    <Link href="/organisasi">Lihat struktur organisasi ↗</Link>
                    <Link href="/academy">Buka Academy ↗</Link>
                  </div>
                </div>
              ) : <div className="demo-workspace-empty">Pilih profil dari daftar untuk melihat konteks.</div>}
            </WorkspacePanel>
          </div>
        </>
      )}

      {module === "organisasi" && (
        <>
          <section className="demo-workspace-stats">
            <Stat label="Biro" value={String(bureauCount)} detail="Konfigurasi prototipe" />
            <Stat label="Bagian" value={String(sectionCount)} detail="Unit turunan" />
            <Stat label="Personel contoh" value={String(demoPersonel.length)} detail="Distribusi sintetis" />
            <Stat label="Posisi pimpinan inti" value={String(coreLeadershipPositions.length)} detail={additionalOrganizationUnits.length + " unit pendukung"} />
          </section>
          <div className="demo-workspace-split">
            <WorkspacePanel title="ORGANIZATION GRAPH · HIERARKI UNIT">
              <div className="demo-bureau-list">
                {organizationBureaus.map((bureau, index) => {
                  const count = demoPersonel.filter((person) => person.unit === bureau.name).length;
                  return (
                    <button type="button" key={bureau.name} onClick={() => setSelectedBureauIndex(index)} className={"demo-bureau-row" + (selectedBureauIndex === index ? " is-selected" : "")}>
                      <span className="demo-bureau-index">{String(index + 1).padStart(2, "0")}</span>
                      <span className="demo-bureau-main"><strong>{bureau.name}</strong><small>{bureau.sections.length} bagian · {count} profil</small></span>
                      <span className="demo-bureau-bar"><i style={{ width: (count / Math.max(1, demoPersonel.length) * 100) + "%" }} /></span>
                      <span className="demo-row-chevron" aria-hidden="true">›</span>
                    </button>
                  );
                })}
              </div>
            </WorkspacePanel>
            <WorkspacePanel title="UNIT CONTEXT · DETAIL ORGANISASI">
              {selectedBureau ? (
                <div className="demo-record-context">
                  <span className="demo-workspace-eyebrow">BIRO TERPILIH</span>
                  <h2 className="demo-context-title">{selectedBureau.name}</h2>
                  <div className="demo-context-stat-row"><strong>{selectedBureau.sections.length}</strong><span>bagian dalam unit</span></div>
                  <div className="demo-context-stat-row"><strong>{selectedBureauPeople.length}</strong><span>profil personel contoh</span></div>
                  <h3>Bagian</h3>
                  <ul className="demo-section-list">
                    {selectedBureau.sections.map((section) => (
                      <li key={section}><span>{section}</span><strong>{selectedBureauPeople.filter((person) => person.section === section).length}</strong></li>
                    ))}
                  </ul>
                  <Link className="demo-context-primary-link" href="/personel">Buka direktori personel ↗</Link>
                  <p className="demo-context-disclaimer">Struktur ini hanya konfigurasi demonstrasi, bukan pengganti SK organisasi.</p>
                </div>
              ) : <div className="demo-workspace-empty">Pilih biro pada hierarki untuk membuka detail.</div>}
            </WorkspacePanel>
          </div>
        </>
      )}

      {module === "academy" && (
        <>
          <section className="demo-workspace-stats">
            <Stat label="Program" value={String(demoTrainingPrograms.length)} detail="Katalog demo" />
            <Stat label="Kapasitas peserta" value={participants.toLocaleString("id-ID")} detail="Akumulasi simulasi" />
            <Stat label="Rata-rata progres" value={progress + "%"} detail="Seluruh program" />
            <Stat label="Selesai" value={String(demoTrainingPrograms.filter((program) => program.status === "Selesai").length)} detail="Status program" />
          </section>
          <div className="demo-workspace-split">
            <WorkspacePanel title="LEARNING CATALOG · PROGRAM">
              <div className="demo-workspace-toolbar">
                <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari program atau kategori…" aria-label="Cari program" />
                <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter program">
                  <option>Semua status</option>{["Berlangsung", "Pendaftaran", "Direncanakan", "Selesai"].map((value) => <option key={value}>{value}</option>)}
                </select>
              </div>
              <div className="demo-program-list">
                {programs.map((program) => (
                  <button type="button" key={program.id} onClick={() => setSelectedProgramId(program.id)} className={"demo-program-row" + (selectedProgram?.id === program.id ? " is-selected" : "")}>
                    <span className="demo-program-icon">▣</span>
                    <span className="demo-program-main"><strong>{program.title}</strong><small>{program.type} · {program.date}</small></span>
                    <StatusPill value={program.status} />
                    <span className="demo-row-chevron" aria-hidden="true">›</span>
                  </button>
                ))}
                {programs.length === 0 && <div className="demo-workspace-empty">Program tidak ditemukan.</div>}
              </div>
            </WorkspacePanel>
            <WorkspacePanel title="PROGRAM CONTEXT · DETAIL">
              {selectedProgram ? (
                <div className="demo-record-context">
                  <span className="demo-workspace-eyebrow">{selectedProgram.type} · {selectedProgram.id}</span>
                  <h2 className="demo-context-title">{selectedProgram.title}</h2>
                  <StatusPill value={selectedProgram.status} />
                  <dl className="demo-record-fields">
                    <div><dt>Tanggal</dt><dd>{new Date(selectedProgram.date + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</dd></div>
                    <div><dt>Kapasitas</dt><dd>{selectedProgram.people.toLocaleString("id-ID")} peserta</dd></div>
                    <div><dt>Progress</dt><dd>{selectedProgram.progress}%</dd></div>
                  </dl>
                  <div className="demo-progress-track"><i style={{ width: selectedProgram.progress + "%" }} /></div>
                  <p className="demo-context-disclaimer">Jadwal dan peserta adalah data sintetis; bukan daftar pelatihan resmi.</p>
                </div>
              ) : <div className="demo-workspace-empty">Pilih program dari katalog untuk melihat detail.</div>}
            </WorkspacePanel>
          </div>
        </>
      )}
    </div>
  );
}
