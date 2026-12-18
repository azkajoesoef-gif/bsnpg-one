"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { JakartaOperationalMap } from "@/app/jakarta-operational-map";
import {
  demoFieldReports,
  demoPersonel,
  demoSeedVersion,
  demoWitnesses,
  demoTrainingPrograms,
  type DemoFieldReport,
  type DemoPerson,
  type DemoWitness,
} from "@/lib/demo-dataset";
import {
  demoActivities,
  demoReports,
  demoDocuments,
  type DemoActivity,
  type DemoReport,
  type DemoDocument,
} from "@/lib/prototype-data";
import { useDemoCollection } from "@/lib/use-demo-collection";

const witnessStoreKey = "bsnpg-one-witness-demo-" + demoSeedVersion;
const cities = [
  "Jakarta Pusat",
  "Jakarta Utara",
  "Jakarta Barat",
  "Jakarta Selatan",
  "Jakarta Timur",
  "Kepulauan Seribu",
];

type WitnessStore = {
  witnesses: DemoWitness[];
  reports: DemoFieldReport[];
};
type DemoAcademyProgram = (typeof demoTrainingPrograms)[number];
type DemoAcademyEnrollmentSummary = {
  id: string; programId: string; personName: string; attendance: string; score: number | null;
  result: string; certificateStatus: string;
};
type DemoAcademyHistorySummary = { id: string; programId: string; participantName: string; action: string; detail: string; changedAt: string };
type DemoWorkflowHistorySummary = { id: string; module: string; recordTitle: string; action: string; detail: string; changedAt: string };
type DemoElectionWorkspaceSummary = {
  period: { name: string; type?: string; status: string };
  tps: Array<{ id: string }>;
  assignments: Array<{ tpsId: string }>;
  results: Array<{ status: string; sourceType?: string }>;
  dptProgress?: Array<{ tpsId: string; dptTotal: number; checkedCount: number; visitTargetCount: number; visitedCount: number; verifiedCount: number }>;
  networkMembers?: Array<{ tpsId: string; witnessId: string; role: string }>;
  decrees?: Array<{ tpsId: string; number: string; issueDate: string }>;
  audit: Array<{ id: string; action: string; detail: string; createdAt: string }>;
};

function formatDate(value: string) {
  if (!value) return "Tanggal belum ditentukan";
  const parsed = new Date(value.length === 10 ? value + "T00:00:00" : value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
}

function Kpi({
  label,
  value,
  note,
  href,
}: {
  label: string;
  value: number;
  note: string;
  href: string;
}) {
  return (
    <Link href={href} className="cc-kpi">
      <span className="cc-kpi-label">{label}</span>
      <strong>{value.toLocaleString("id-ID")}</strong>
      <small>{note}</small>
      <span className="cc-kpi-link">Buka rincian <span aria-hidden="true">↗</span></span>
    </Link>
  );
}

function EmptyIntegratedState() {
  return (
    <section className="cc-integrated-empty">
      <span className="cc-eyebrow">COMMAND CENTER · MODE TERINTEGRASI</span>
      <h1>Command Center BSNPG</h1>
      <p>
        Dashboard lintas-modul sedang disiapkan. Pada tahap ini, ringkasan demo
        tidak ditampilkan pada akun terintegrasi dan belum ada angka yang
        diambil dari database organisasi.
      </p>
      <div className="cc-empty-note">
        Data operasional akan ditampilkan setelah rancangan workflow, sumber
        data, dan integrasi database disepakati. Tidak ada angka simulasi yang
        ditampilkan sebagai data aktual.
      </div>
      <div className="cc-quick-links">
        <Link href="/organisasi">Organisasi</Link>
        <Link href="/personel">Personel</Link>
        <Link href="/kegiatan">Kegiatan</Link>
        <Link href="/laporan">Laporan</Link>
      </div>
    </section>
  );
}

function DemoCommandCenter() {
  const [people, , peopleReady] = useDemoCollection<DemoPerson>(
    "bsnpg-one-demo-personnel-v1-" + demoSeedVersion,
    demoPersonel,
  );
  const [activities, , activitiesReady] = useDemoCollection<DemoActivity>(
    "bsnpg-one-demo-activities-" + demoSeedVersion,
    demoActivities,
  );
  const [internalReports, , reportsReady] = useDemoCollection<DemoReport>(
    "bsnpg-one-demo-reports-" + demoSeedVersion,
    demoReports,
  );
  const [documents, , documentsReady] = useDemoCollection<DemoDocument>(
    "bsnpg-one-demo-documents-" + demoSeedVersion,
    demoDocuments,
  );
  const [academyPrograms, , academyProgramsReady] = useDemoCollection<DemoAcademyProgram>(
    "bsnpg-one-demo-programs-v1-" + demoSeedVersion,
    demoTrainingPrograms,
  );
  const [academyEnrollments, , academyEnrollmentsReady] = useDemoCollection<DemoAcademyEnrollmentSummary>(
    "bsnpg-one-demo-academy-enrollments-v1-" + demoSeedVersion,
    [],
  );
  const [academyHistory, , academyHistoryReady] = useDemoCollection<DemoAcademyHistorySummary>(
    "bsnpg-one-demo-academy-history-v1-" + demoSeedVersion,
    [],
  );
  const [workflowHistory, , workflowHistoryReady] = useDemoCollection<DemoWorkflowHistorySummary>(
    "bsnpg-one-demo-workflow-history-" + demoSeedVersion,
    [],
  );
  const [electionWorkspace, setElectionWorkspace] = useState<DemoElectionWorkspaceSummary | null>(null);
  const [electionReady, setElectionReady] = useState(false);
  const [witnessStore, setWitnessStore] = useState<WitnessStore>({
    witnesses: demoWitnesses,
    reports: demoFieldReports,
  });
  const [witnessReady, setWitnessReady] = useState(false);
  const [selectedCity, setSelectedCity] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem("bsnpg-one-election-workspace-" + demoSeedVersion);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<DemoElectionWorkspaceSummary>;
          if (parsed.period && Array.isArray(parsed.tps) && Array.isArray(parsed.assignments) && Array.isArray(parsed.results) && Array.isArray(parsed.audit)) {
            setElectionWorkspace(parsed as DemoElectionWorkspaceSummary);
          }
        }
      } catch (error) {
        console.warn("Ringkasan pengamanan suara tidak dapat dibaca.", error);
      } finally {
        setElectionReady(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(witnessStoreKey);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<WitnessStore>;
          setWitnessStore({
            witnesses: Array.isArray(parsed.witnesses) ? parsed.witnesses : demoWitnesses,
            reports: Array.isArray(parsed.reports) ? parsed.reports : demoFieldReports,
          });
        }
      } catch (error) {
        console.warn("Ringkasan demo saksi tidak dapat dibaca.", error);
      } finally {
        setWitnessReady(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const ready = peopleReady && activitiesReady && reportsReady && documentsReady && academyProgramsReady && academyEnrollmentsReady && academyHistoryReady && workflowHistoryReady && electionReady && witnessReady;
  const witnesses = witnessStore.witnesses;
  const fieldReports = witnessStore.reports;

  const activePeople = people.filter((person) => person.status === "Aktif").length;
  const verifiedWitnesses = witnesses.filter((witness) =>
    ["Terverifikasi", "Ditugaskan", "Belum check-in", "Aktif di TPS", "Selesai"].includes(witness.status),
  ).length;
  const assignedWitnesses = witnesses.filter((witness) =>
    ["Ditugaskan", "Belum check-in", "Aktif di TPS", "Selesai"].includes(witness.status),
  ).length;
  const fieldReportsOpen = fieldReports.filter((report) => report.status !== "Selesai");
  const internalReportsOpen = internalReports.filter((report) => report.status !== "Selesai").length;
  const ongoingActivities = activities.filter((activity) => activity.status === "Berlangsung").length;
  const unverifiedWitnesses = witnesses.filter((witness) => witness.status === "Perlu verifikasi").length;
  const notYetAssigned = witnesses.filter((witness) => witness.status === "Terverifikasi").length;
  const urgentReports = fieldReportsOpen.filter((report) =>
    report.priority === "Tinggi" || report.priority === "Mendesak",
  ).length;
  const academyAttendanceCount = academyEnrollments.filter((item) => item.attendance === "Hadir").length;
  const academyPassedCount = academyEnrollments.filter((item) => item.result === "Lulus").length;
  const academyCertificateCount = academyEnrollments.filter((item) => item.certificateStatus === "Dicatat (simulasi)").length;
  const academyUpcomingPrograms = academyPrograms.filter((program) => program.status !== "Selesai").length;
  const tpsAssignedCount = electionWorkspace ? new Set(electionWorkspace.assignments.map((item) => item.tpsId)).size : null;
  const resultsPendingCount = electionWorkspace ? electionWorkspace.results.filter((item) => item.status !== "Diperiksa internal").length : null;
  const resultsReviewedCount = electionWorkspace ? electionWorkspace.results.filter((item) => item.status === "Diperiksa internal").length : null;
  const dptProgressRows = electionWorkspace?.dptProgress ?? [];
  const dptTpsCount = new Set(dptProgressRows.map((item) => item.tpsId)).size;
  const dptCheckedCount = dptProgressRows.reduce((sum, item) => sum + item.checkedCount, 0);
  const dptVisitedCount = dptProgressRows.reduce((sum, item) => sum + item.visitedCount, 0);
  const networkRows = electionWorkspace?.networkMembers ?? [];
  const networkTpsCount = new Set(networkRows.map((item) => item.tpsId)).size;
  const networkDecreeCount = (electionWorkspace?.decrees ?? []).length;
  const latestDocuments = [...documents].sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, 4);
  const crossModuleHistory = [
    ...workflowHistory.map((item) => ({ id: item.id, module: item.module, title: item.recordTitle, action: item.action, detail: item.detail, changedAt: item.changedAt })),
    ...academyHistory.map((item) => ({ id: item.id, module: "Academy", title: item.participantName, action: item.action, detail: item.detail, changedAt: item.changedAt })),
    ...(electionWorkspace?.audit ?? []).map((item) => ({ id: item.id, module: "Pengamanan Suara", title: electionWorkspace?.period.name ?? "Periode simulasi", action: item.action, detail: item.detail, changedAt: item.createdAt })),
  ].sort((a, b) => b.changedAt.localeCompare(a.changedAt)).slice(0, 16);

  const citySummary = useMemo(() => cities.map((city) => {
    const cityWitnesses = witnesses.filter((witness) => witness.city === city);
    const witnessIds = new Set(cityWitnesses.map((witness) => witness.id));
    return {
      city,
      total: cityWitnesses.length,
      active: cityWitnesses.filter((witness) => witness.status === "Aktif di TPS").length,
      openReports: fieldReports.filter(
        (report) => witnessIds.has(report.witnessId) && report.status !== "Selesai",
      ).length,
    };
  }), [witnesses, fieldReports]);

  const visibleActivities = [...activities]
    .sort((first, second) => second.date.localeCompare(first.date))
    .slice(0, 4);
  const latestReports = [...fieldReports]
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
    .slice(0, 5);
  const selectedCitySummary = citySummary.find((region) => region.city === selectedCity);
  const witnessById = useMemo(
    () => new Map(witnesses.map((witness) => [witness.id, witness])),
    [witnesses],
  );

  if (!ready) {
    return (
      <div className="cc-loading" role="status">
        <span className="cc-loading-dot" />
        Menyiapkan ringkasan data simulasi...
      </div>
    );
  }

  return (
    <div className="cc-root">
      <header className="cc-page-header">
        <div>
          <span className="cc-eyebrow">PUSAT KENDALI · BSNPG DKI JAKARTA</span>
          <h1>Command Center BSNPG</h1>
          <p>Gambaran organisasi, kesiapan saksi, kegiatan, dan laporan dalam satu ruang kendali.</p>
        </div>
        <div className="cc-data-state" aria-label="Mode simulasi">
          <span />
          <div><strong>MODE SIMULASI</strong><small>Data lokal browser</small></div>
        </div>
      </header>

      <section className="cc-hero">
        <div className="cc-hero-copy">
          <span className="cc-hero-kicker">OPERATIONAL OVERVIEW · DKI JAKARTA</span>
          <h2>Satu pandangan untuk seluruh operasional BSNPG.</h2>
          <p>
            Pantau pekerjaan organisasi dan kesiapan pengelolaan saksi. Pilih
            indikator untuk membuka modul sumber dan melanjutkan pekerjaan.
          </p>
          <div className="cc-hero-actions">
            <Link href="/pengelolaan-saksi">Buka pengelolaan saksi <span aria-hidden="true">→</span></Link>
            <Link href="/input-data">Pusat Input Data <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
        <div className="cc-hero-summary">
          <div>
            <span>Personel aktif</span>
            <strong>{activePeople.toLocaleString("id-ID")}</strong>
            <small>Data direktori personel demo</small>
          </div>
          <div>
            <span>Saksi terdaftar</span>
            <strong>{witnesses.length.toLocaleString("id-ID")}</strong>
            <small>Seluruh wilayah pada dataset demo</small>
          </div>
        </div>
      </section>

      <section className="cc-kpi-grid" aria-label="Indikator utama">
        <Kpi label="Saksi terverifikasi" value={verifiedWitnesses} note="Termasuk saksi yang sudah ditugaskan" href="/pengelolaan-saksi" />
        <Kpi label="Memiliki penugasan" value={assignedWitnesses} note="Termasuk tugas yang sudah selesai" href="/pengelolaan-saksi" />
        <Kpi label="Laporan lapangan terbuka" value={fieldReportsOpen.length} note="Belum berstatus selesai" href="/pengelolaan-saksi" />
        <Kpi label="Kegiatan berlangsung" value={ongoingActivities} note="Dari daftar kegiatan demo" href="/kegiatan" />
      </section>

      <section className="cc-cross-module-grid" aria-label="Ringkasan lintas modul">
        <article className="cc-panel cc-cross-module-panel">
          <div className="cc-panel-heading">
            <div><strong>Pengamanan Suara</strong><small>{electionWorkspace ? electionWorkspace.period.name : "Periode belum dikonfigurasi"}</small></div>
            <span className="cc-mini-tag">SIMULASI</span>
          </div>
          {electionWorkspace ? <>
            <div className="cc-cross-module-metrics">
              <div><span>TPS master</span><strong>{electionWorkspace.tps.length}</strong></div>
              <div><span>TPS dengan saksi</span><strong>{tpsAssignedCount ?? 0}</strong></div>
              <div><span>TPS dengan rekap DPT</span><strong>{dptTpsCount}</strong><small>{dptCheckedCount.toLocaleString("id-ID")} ceklis · {dptVisitedCount.toLocaleString("id-ID")} visitasi</small></div>
              <div><span>TPS dengan jaringan</span><strong>{networkTpsCount}</strong><small>{networkRows.length.toLocaleString("id-ID")} pengurus/anggota · {networkDecreeCount} metadata SK</small></div>
              <div><span>Hasil menunggu</span><strong>{resultsPendingCount ?? 0}</strong></div>
              <div><span>Diperiksa internal</span><strong>{resultsReviewedCount ?? 0}</strong></div>
            </div>
            <div className="cc-cross-module-note">{electionWorkspace.period.type || "Konteks pemilihan"} · Status periode: {electionWorkspace.period.status}. Rekap hanya berasal dari workspace simulasi.</div>
          </> : <div className="cc-cross-module-empty">Belum ada periode atau master TPS pada browser ini. Buat konfigurasi di workspace Pengamanan Suara untuk menampilkan ringkasan.</div>}
          <Link className="cc-panel-link" href="/pengamanan-suara">Buka Pengamanan Suara <span aria-hidden="true">→</span></Link>
        </article>
        <article className="cc-panel cc-cross-module-panel">
          <div className="cc-panel-heading">
            <div><strong>Academy & Dokumen</strong><small>Program pembekalan dan repositori administrasi</small></div>
            <span className="cc-mini-tag">SIMULASI</span>
          </div>
          <div className="cc-cross-module-metrics">
            <div><span>Program Academy</span><strong>{academyPrograms.length}</strong><small>{academyUpcomingPrograms} belum selesai</small></div>
            <div><span>Peserta terdaftar</span><strong>{academyEnrollments.length}</strong><small>{academyAttendanceCount} hadir</small></div>
            <div><span>Lulus evaluasi</span><strong>{academyPassedCount}</strong><small>{academyCertificateCount} sertifikat dicatat</small></div>
            <div><span>Metadata dokumen</span><strong>{documents.length}</strong><small>{documents.filter((item) => item.classification === "Terbatas").length} berklasifikasi terbatas</small></div>
          </div>
          <div className="cc-cross-module-shortcuts">
            <Link href="/academy">Buka Academy <span aria-hidden="true">↗</span></Link>
            <Link href="/dokumen">Buka register dokumen <span aria-hidden="true">↗</span></Link>
          </div>
        </article>
      </section>

      <section className="cc-section-heading">
        <div><span className="cc-eyebrow">PETA OPERASIONAL</span><h2>Cakupan wilayah DKI Jakarta</h2></div>
        <span className="cc-section-meta">Ringkasan saksi · data simulasi</span>
      </section>

      <section className="cc-map-grid">
        <div className="cc-panel cc-map-panel">
          <div className="cc-panel-heading">
            <div><strong>Peta wilayah operasional</strong><small>Pilih wilayah pada peta atau daftar untuk melihat ringkasannya.</small></div>
            <span className="cc-mini-tag">SIMULASI</span>
          </div>
          <div className="cc-map-body">
            <JakartaOperationalMap
              citySummary={citySummary}
              selectedCity={selectedCity}
              onSelectCity={(city) => setSelectedCity((current) => current === city ? "" : city)}
            />
          </div>
          <div className="cc-map-footnote">
            Batas administrasi berasal dari layer peta pemerintah DKI Jakarta; basemap © OpenStreetMap contributors.
            Titik TPS/personel tidak ditampilkan karena dataset demo tidak memiliki koordinat tervalidasi.
          </div>
        </div>

        <aside className="cc-panel cc-region-panel">
          <div className="cc-panel-heading">
            <div><strong>Ringkasan wilayah</strong><small>{selectedCitySummary ? selectedCitySummary.city : "Enam wilayah administrasi"}</small></div>
            {selectedCitySummary && <button type="button" onClick={() => setSelectedCity("")}>Reset</button>}
          </div>
          {citySummary.map((region, index) => (
            <button
              key={region.city}
              type="button"
              className={"cc-region-row" + (selectedCity === region.city ? " is-selected" : "")}
              aria-pressed={selectedCity === region.city}
              onClick={() => setSelectedCity((current) => current === region.city ? "" : region.city)}
            >
              <span className="cc-region-index">{String(index + 1).padStart(2, "0")}</span>
              <span className="cc-region-name"><strong>{region.city}</strong><small>{region.active} check-in demo · {region.openReports} laporan terbuka</small></span>
              <strong className="cc-region-count">{region.total}</strong>
            </button>
          ))}
          <div className="cc-region-total">
            <span>Total saksi demo</span><strong>{selectedCitySummary ? selectedCitySummary.total : witnesses.length}</strong>
          </div>
          <Link className="cc-panel-link" href="/pengelolaan-saksi">
            Buka register saksi <span aria-hidden="true">→</span>
          </Link>
        </aside>
      </section>

      <section className="cc-lower-grid">
        <div className="cc-panel">
          <div className="cc-panel-heading">
            <div><strong>Perlu perhatian</strong><small>Item yang membutuhkan tindak lanjut di data demo.</small></div>
            <span className="cc-mini-tag">OPERASIONAL</span>
          </div>
          <div className="cc-attention-list">
            <Link href="/pengelolaan-saksi">
              <span className="cc-attention-number">{unverifiedWitnesses}</span>
              <span><strong>Pendaftar perlu verifikasi</strong><small>Periksa data dan kelengkapan administrasi saksi.</small></span>
              <span aria-hidden="true">↗</span>
            </Link>
            <Link href="/pengelolaan-saksi">
              <span className="cc-attention-number">{notYetAssigned}</span>
              <span><strong>Saksi terverifikasi belum ditugaskan</strong><small>Penempatan dilakukan setelah kebutuhan wilayah diperiksa.</small></span>
              <span aria-hidden="true">↗</span>
            </Link>
            <Link href="/pengelolaan-saksi">
              <span className="cc-attention-number">{urgentReports}</span>
              <span><strong>Laporan berprioritas tinggi</strong><small>Periksa catatan faktual dan tentukan tindak lanjut.</small></span>
              <span aria-hidden="true">↗</span>
            </Link>
            <Link href="/laporan">
              <span className="cc-attention-number">{internalReportsOpen}</span>
              <span><strong>Laporan organisasi terbuka</strong><small>Register laporan administrasi dan kegiatan.</small></span>
              <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>

        <div className="cc-panel">
          <div className="cc-panel-heading">
            <div><strong>Kegiatan terbaru</strong><small>Agenda dari workspace Kegiatan.</small></div>
            <Link href="/kegiatan">Lihat semua ↗</Link>
          </div>
          <div className="cc-activity-list">
            {visibleActivities.map((activity) => (
              <article key={activity.id}>
                <span className="cc-activity-date">{formatDate(activity.date)}</span>
                <div><strong>{activity.title}</strong><small>{activity.category} · {activity.location}</small></div>
                <span className={"cc-activity-status " + (activity.status === "Berlangsung" ? "is-live" : activity.status === "Selesai" ? "is-done" : "")}>{activity.status}</span>
              </article>
            ))}
            {visibleActivities.length === 0 && <p className="cc-empty-inline">Belum ada kegiatan dalam koleksi demo.</p>}
          </div>
        </div>
      </section>

      <section className="cc-panel cc-cross-history-panel">
        <div className="cc-panel-heading">
          <div><strong>Riwayat operasional terkini</strong><small>Perubahan lintas Kegiatan, Laporan, Dokumen, Academy dan Pengamanan Suara.</small></div>
          <span className="cc-mini-tag">LOKAL · SIMULASI</span>
        </div>
        {crossModuleHistory.length ? <div className="cc-cross-history-list">
          {crossModuleHistory.map((item) => (
            <article key={item.module + "-" + item.id}>
              <span className="cc-cross-history-module">{item.module}</span>
              <div><strong>{item.action} · {item.title}</strong><small>{item.detail}</small></div>
              <time>{formatDate(item.changedAt)}</time>
            </article>
          ))}
        </div> : <p className="cc-empty-inline">Belum ada aktivitas lintas modul pada browser demo ini.</p>}
      </section>

      <section className="cc-panel cc-cross-documents-panel">
        <div className="cc-panel-heading">
          <div><strong>Metadata dokumen terbaru</strong><small>Register dokumen demo, bukan konten file sumber.</small></div>
          <Link href="/dokumen">Lihat register ↗</Link>
        </div>
        {latestDocuments.length ? <div className="cc-cross-document-list">
          {latestDocuments.map((document) => (
            <article key={document.id}>
              <div><strong>{document.title}</strong><small>{document.category} · Versi {document.version || "1.0"} · {document.ownerUnit || "Unit belum ditetapkan"}</small></div>
              <span>{document.classification || "Internal"}</span>
            </article>
          ))}
        </div> : <p className="cc-empty-inline">Belum ada metadata dokumen pada browser demo ini.</p>}
      </section>

      <section className="cc-panel cc-reports-panel">
        <div className="cc-panel-heading">
          <div><strong>Laporan lapangan terbaru</strong><small>Ringkasan yang dikirim melalui workspace saksi.</small></div>
          <Link href="/pengelolaan-saksi">Buka pengelolaan saksi ↗</Link>
        </div>
        <div className="cc-report-list">
          {latestReports.map((report) => {
            const witness = witnessById.get(report.witnessId);
            return (
              <article key={report.id}>
                <div className="cc-report-id">{report.id}</div>
                <div className="cc-report-main">
                  <strong>{report.category}</strong>
                  <small>{witness ? witness.name + " · " + witness.city + " / " + witness.district : "Profil saksi tidak ditemukan"}</small>
                  <p>{report.description}</p>
                </div>
                <span className={"cc-priority " + (report.priority === "Mendesak" || report.priority === "Tinggi" ? "is-high" : "")}>{report.priority}</span>
                <span className="cc-report-status">{report.status}</span>
                <time>{formatDate(report.createdAt)}</time>
              </article>
            );
          })}
          {latestReports.length === 0 && <p className="cc-empty-inline">Belum ada laporan lapangan.</p>}
        </div>
      </section>

      <section className="cc-quick-links">
        <div><span className="cc-eyebrow">AKSES CEPAT</span><h2>Ruang kerja BSNPG</h2></div>
        <div className="cc-quick-grid">
          <Link href="/organisasi"><strong>Organisasi</strong><small>Struktur dan unit kerja</small><span>↗</span></Link>
          <Link href="/personel"><strong>Personel</strong><small>Direktori personel</small><span>↗</span></Link>
          <Link href="/pengelolaan-saksi"><strong>Pengelolaan Saksi</strong><small>Verifikasi dan penugasan</small><span>↗</span></Link>
          <Link href="/portal-saksi"><strong>Portal Saksi</strong><small>Workspace lapangan</small><span>↗</span></Link>
          <Link href="/academy"><strong>BSNPG Academy</strong><small>Program pembekalan</small><span>↗</span></Link>
          <Link href="/dokumen"><strong>Dokumen</strong><small>Repositori administrasi</small><span>↗</span></Link>
        </div>
      </section>
    </div>
  );
}

export function CommandCenterWorkspace({ demoMode }: { demoMode: boolean }) {
  return demoMode ? <DemoCommandCenter /> : <EmptyIntegratedState />;
}
