"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { demoWitnesses, demoFieldReports, demoSeedVersion, type DemoWitness, type DemoFieldReport } from "@/lib/demo-dataset";
import { reportCategories, priorityStyles } from "@/lib/master-data";
import { Button, MetricCard, PageHeader, SectionCard, StatusBadge } from "@/components/ui";

type ViewMode = "pengelola" | "saksi";
type WitnessStatus = "Perlu verifikasi" | "Terverifikasi" | "Ditugaskan" | "Belum check-in" | "Aktif di TPS" | "Selesai";
type ReportStatus = "Diterima" | "Ditinjau" | "Perlu informasi" | "Ditindaklanjuti" | "Selesai";
type Priority = "Rendah" | "Sedang" | "Tinggi" | "Mendesak";

type Witness = DemoWitness;
type FieldReport = DemoFieldReport;

const STORE_KEY = "bsnpg-one-witness-demo-" + demoSeedVersion;

const seedWitnesses: Witness[] = demoWitnesses;
const seedReports: FieldReport[] = demoFieldReports;

const cities = ["Jakarta Pusat", "Jakarta Utara", "Jakarta Barat", "Jakarta Selatan", "Jakarta Timur", "Kepulauan Seribu"];
function id() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
}
function formatDate(value: string | null) {
  if (!value) return "Belum check-in";
  return new Date(value).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });
}
function initials(value: string) {
  return value.split(" ").slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
}

export function WitnessWorkspace({ initialMode = "pengelola" }: { initialMode?: ViewMode }) {
  const mode = initialMode;
  const [witnesses, setWitnesses] = useState<Witness[]>(seedWitnesses);
  const [reports, setReports] = useState<FieldReport[]>(seedReports);
  const [hydrated, setHydrated] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua status");
  const [cityFilter, setCityFilter] = useState("");
  const [showWitnessForm, setShowWitnessForm] = useState(false);
  const [showReportForm, setShowReportForm] = useState(false);
  const [selectedWitnessId, setSelectedWitnessId] = useState(seedWitnesses[0].id);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [checklist, setChecklist] = useState([false, false, false]);
  const [reportCategory, setReportCategory] = useState("Kendala kehadiran");
  const [reportPriority, setReportPriority] = useState<Priority>("Sedang");
  const [attachmentName, setAttachmentName] = useState("");

  useEffect(() => {
    const restoreDemo = () => {
      try {
        const raw = window.localStorage.getItem(STORE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as { witnesses?: Witness[]; reports?: FieldReport[] };
          if (Array.isArray(parsed.witnesses)) setWitnesses(parsed.witnesses);
          if (Array.isArray(parsed.reports)) setReports(parsed.reports);
        }
      } catch (restoreError) {
        console.warn("BSNPG demo data could not be restored.", restoreError);
      }
      setHydrated(true);
    };
    const timer = window.setTimeout(restoreDemo, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify({ witnesses, reports }));
    } catch (storageError) {
      console.warn("BSNPG demo data could not be saved in this browser.", storageError);
    }
  }, [hydrated, witnesses, reports]);

  const selectedWitness = witnesses.find((witness) => witness.id === selectedWitnessId) ?? witnesses[0];
  const activeCount = witnesses.filter((witness) => witness.status === "Aktif di TPS").length;
  const assignedCount = witnesses.filter((witness) => ["Ditugaskan", "Belum check-in", "Aktif di TPS", "Selesai"].includes(witness.status)).length;
  const verifiedCount = witnesses.filter((witness) => ["Terverifikasi", "Ditugaskan", "Belum check-in", "Aktif di TPS", "Selesai"].includes(witness.status)).length;
  const openReports = reports.filter((report) => report.status !== "Selesai").length;
  const filteredWitnesses = useMemo(() => witnesses.filter((witness) => {
    const query = search.trim().toLocaleLowerCase("id-ID");
    const matchesQuery = !query || [witness.name, witness.city, witness.district, witness.village, witness.tps].join(" ").toLocaleLowerCase("id-ID").includes(query);
    const matchesStatus = statusFilter === "Semua status" || witness.status === statusFilter;
    const matchesCity = !cityFilter || witness.city === cityFilter;
    return matchesQuery && matchesStatus && matchesCity;
  }), [witnesses, search, statusFilter, cityFilter]);
  const citySummary = useMemo(() => cities.map((city) => ({
    city,
    total: witnesses.filter((witness) => witness.city === city).length,
    active: witnesses.filter((witness) => witness.city === city && witness.status === "Aktif di TPS").length,
  })), [witnesses]);

  function updateWitness(witnessId: string, patch: Partial<Witness>) {
    setWitnesses((current) => current.map((witness) => witness.id === witnessId ? { ...witness, ...patch } : witness));
  }
  function createWitness(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") || "").trim();
    const phone = String(data.get("phone") || "").trim();
    const city = String(data.get("city") || "");
    const district = String(data.get("district") || "").trim();
    const village = String(data.get("village") || "").trim();
    const tps = String(data.get("tps") || "").trim();
    if (!name || !district || !village || !tps) {
      setError("Lengkapi nama dan wilayah penugasan yang diperlukan.");
      return;
    }
    const item: Witness = { id: id(), name, phone: phone ? phone.replace(/\d(?=\d{3})/g, "•") : "Belum diisi", city, district, village, tps: tps.toUpperCase(), status: "Perlu verifikasi", checkinAt: null, coordinator: "Koordinator Demo Baru" };
    setWitnesses((current) => [item, ...current]);
    setSelectedWitnessId(item.id);
    setShowWitnessForm(false);
    setNotice("Pendaftaran saksi demo ditambahkan. Data hanya tersimpan pada browser ini.");
    setError("");
  }
  function handleWitnessStatus(witness: Witness, status: WitnessStatus) {
    updateWitness(witness.id, { status });
    setNotice("Status " + witness.name + " diubah menjadi " + status + " pada data demo.");
  }
  function checkIn() {
    if (!selectedWitness) return;
    const stamp = new Date().toISOString();
    updateWitness(selectedWitness.id, { status: "Aktif di TPS", checkinAt: stamp });
    setNotice("Check-in demo tercatat pada " + formatDate(stamp) + ". Lokasi GPS tidak direkam dalam mode ini.");
  }
  function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedWitness) return;
    const data = new FormData(event.currentTarget);
    const description = String(data.get("description") || "").trim();
    if (description.length < 8) {
      setError("Tulis keterangan minimal 8 karakter agar laporan dapat dipahami.");
      return;
    }
    const item: FieldReport = {
      id: id(),
      witnessId: selectedWitness.id,
      category: reportCategory,
      priority: reportPriority,
      description,
      createdAt: new Date().toISOString(),
      status: "Diterima",
      attachmentName: attachmentName || null,
    };
    setReports((current) => [item, ...current]);
    setShowReportForm(false);
    setAttachmentName("");
    setNotice("Laporan demo berhasil dibuat. Data dan nama lampiran tersimpan di browser ini, belum dikirim ke server.");
    setError("");
    event.currentTarget.reset();
  }
  function downloadDemoReport() {
    const rows = [
      ["ID", "Nama Saksi", "Wilayah", "TPS", "Kategori", "Prioritas", "Status", "Waktu"],
      ...reports.map((report) => {
        const witness = witnesses.find((item) => item.id === report.witnessId);
        return [report.id, witness?.name || "Tidak diketahui", [witness?.city, witness?.district, witness?.village].filter(Boolean).join(" / "), witness?.tps || "", report.category, report.priority, report.status, formatDate(report.createdAt)];
      }),
    ];
    const csv = "\uFEFF" + rows.map((row) => row.map((cell) => "\"" + String(cell).replaceAll("\"", "\"\"") + "\"").join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "BSNPG-ONE-DEMO-laporan-saksi.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const readinessPercent = witnesses.length ? Math.round((verifiedCount / witnesses.length) * 100) : 0;
  const readinessMetrics = [
    { label: "Verifikasi", value: verifiedCount, total: witnesses.length, tone: "bg-[#d7b653]" },
    { label: "Penugasan", value: assignedCount, total: witnesses.length, tone: "bg-[#9b8bd3]" },
    { label: "Check-in", value: activeCount, total: witnesses.length, tone: "bg-[#54c8a4]" },
  ];

  return (
    <div className="space-y-5">
      <section className="space-y-5">
          <PageHeader
            eyebrow={mode === "pengelola" ? "OPERASI SAKSI · DKI JAKARTA" : "FIELD OPERATIONS · DKI JAKARTA"}
            title={mode === "pengelola" ? "Command Center Saksi" : "Portal Saksi Lapangan"}
            description={mode === "pengelola" ? "Pantau proses verifikasi, penempatan, kesiapan, kehadiran, dan tindak lanjut laporan pada satu ruang kendali." : "Akses penugasan, lakukan checklist persiapan dan check-in, serta kirim laporan lapangan."}
            actions={<span className="inline-flex items-center gap-2 rounded-full border border-[#E3E8EF] bg-white px-3 py-2 text-[11px] font-medium text-[#617086]"><span className="h-2 w-2 rounded-full bg-emerald-500"></span>{hydrated ? "Data demo siap" : "Menyiapkan data…"}</span>}
          />

          {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{notice}</div>}
          {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>}

          {mode === "pengelola" && (
            <details className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
                <span><span className="block text-[9px] font-extrabold uppercase tracking-[.18em] text-[#a17c19]">Panduan operasional</span><span className="mt-1 block text-sm font-bold text-[#10213d]">Alur kerja & prinsip pemantauan</span><span className="mt-0.5 block text-[10px] text-slate-500">Buka ringkasan proses dan batasan penggunaan portal.</span></span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-600 transition group-open:rotate-180">⌄</span>
              </summary>
              <div className="grid gap-4 border-t border-slate-100 p-4 md:grid-cols-2 sm:p-5">
                <div><Eyebrow>Alur kerja pengelola</Eyebrow><div className="mt-3 grid grid-cols-2 gap-2">{[["01","Pendaftaran","Catat data pendaftar"],["02","Verifikasi","Periksa kelengkapan"],["03","Penugasan","Tetapkan wilayah dan TPS"],["04","Monitoring","Pantau check-in dan laporan"]].map(step=><div key={step[0]} className="rounded-xl bg-slate-50 p-3"><div className="text-[10px] font-black text-[#b48b1f]">{step[0]}</div><div className="mt-1 text-xs font-bold text-[#10213d]">{step[1]}</div><div className="mt-1 text-[10px] leading-4 text-slate-500">{step[2]}</div></div>)}</div></div>
                <div><Eyebrow>Kontrol operasional</Eyebrow><h3 className="mt-2 text-sm font-bold text-[#10213d]">Prinsip pemantauan</h3><ul className="mt-3 space-y-2 text-xs leading-5 text-slate-600"><li>• Check-in hanya mencatat tindakan pengguna; GPS belum diaktifkan.</li><li>• Laporan ditujukan untuk kendala dan kepatuhan prosedur, bukan mengubah proses pemungutan atau penghitungan suara.</li><li>• Setiap data demo diberi label simulasi dan tidak mewakili penugasan resmi.</li></ul></div>
              </div>
            </details>
          )}

          {mode === "pengelola" ? (
            <>
              <section className="relative overflow-hidden rounded-3xl border border-[#213b60] bg-[#10213d] text-white shadow-xl shadow-[#10213d]/10">
                <div className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full border-[44px] border-white/[.035]" />
                <div className="pointer-events-none absolute -bottom-32 left-[38%] h-64 w-64 rounded-full border border-[#d7b653]/15" />
                <div className="relative grid lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,.85fr)]">
                  <div className="min-w-0 p-5 sm:p-7 lg:p-8">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-2 rounded-full border border-[#d7b653]/35 bg-[#d7b653]/10 px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-[.18em] text-[#e8c969]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#e8c969]" />
                        Ruang kendali operasional
                      </span>
                      <span className="rounded-full border border-white/10 bg-white/[.06] px-3 py-1.5 text-[9px] font-semibold uppercase tracking-wider text-slate-300">Data simulasi</span>
                    </div>
                    <h2 className="mt-5 max-w-2xl text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl lg:text-[2.15rem]">
                      Kesiapan saksi DKI Jakarta, dalam satu pandangan.
                    </h2>
                    <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">
                      Pantau alur pendaftaran, verifikasi, penugasan, kehadiran, dan laporan lapangan tanpa berpindah ruang kerja.
                    </p>

                    <div className="mt-6 grid max-w-lg grid-cols-2 gap-3">
                      <div className="rounded-2xl border border-white/10 bg-white/[.07] p-4">
                        <div className="text-[10px] font-medium text-slate-300">Saksi terdaftar</div>
                        <div className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums">{witnesses.length.toLocaleString("id-ID")}</div>
                        <div className="mt-1 text-[10px] text-slate-400">Seluruh wilayah demo</div>
                      </div>
                      <div className="rounded-2xl border border-white/10 bg-white/[.07] p-4">
                        <div className="text-[10px] font-medium text-slate-300">Laporan terbuka</div>
                        <div className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums">{openReports.toLocaleString("id-ID")}</div>
                        <div className="mt-1 text-[10px] text-slate-400">Menunggu tindak lanjut</div>
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap gap-2">
                      <button type="button" onClick={() => { setShowWitnessForm(true); setError(""); }} className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[#d7b653] px-4 py-2.5 text-xs font-extrabold text-[#10213d] transition hover:bg-[#e7c96e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3d77c] focus-visible:ring-offset-2 focus-visible:ring-offset-[#10213d]">
                        + Tambah pendaftar
                      </button>
                      <button type="button" onClick={downloadDemoReport} className="inline-flex min-h-10 items-center justify-center rounded-xl border border-white/15 bg-white/[.06] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/[.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60">
                        ↓ Ekspor laporan
                      </button>
                    </div>
                  </div>

                  <aside className="m-3 rounded-2xl border border-white/10 bg-[#1a3457] p-4 sm:m-4 sm:p-5 lg:my-4 lg:mr-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-[9px] font-extrabold uppercase tracking-[.18em] text-[#e3c365]">Operational readiness</div>
                        <h3 className="mt-1 text-sm font-bold text-white">Indeks kesiapan demo</h3>
                      </div>
                      <span className="rounded-full border border-[#e3c365]/25 bg-[#e3c365]/10 px-2.5 py-1 text-[9px] font-extrabold tracking-wider text-[#e3c365]">SIMULASI</span>
                    </div>

                    <div className="mt-5 flex items-center gap-4">
                      <div className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full" style={{ background: `conic-gradient(#d7b653 ${readinessPercent}%, rgba(255,255,255,.12) 0)` }}>
                        <div className="flex h-[4.35rem] w-[4.35rem] items-center justify-center rounded-full bg-[#1a3457] text-lg font-extrabold tabular-nums text-white">{readinessPercent}%</div>
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white">Verifikasi saksi</div>
                        <p className="mt-1 text-xs leading-5 text-slate-300">{verifiedCount.toLocaleString("id-ID")} dari {witnesses.length.toLocaleString("id-ID")} saksi tercatat lolos verifikasi pada data simulasi.</p>
                        <p className="mt-2 text-[10px] leading-4 text-slate-400">Indikator dihitung otomatis dari status data demo.</p>
                      </div>
                    </div>

                    <div className="mt-6 space-y-4">
                      {readinessMetrics.map((item) => {
                        const percent = item.total ? Math.round((item.value / item.total) * 100) : 0;
                        return (
                          <div key={item.label}>
                            <div className="mb-1.5 flex items-center justify-between gap-3 text-[10px]">
                              <span className="font-semibold text-slate-200">{item.label}</span>
                              <span className="font-bold tabular-nums text-white">{percent}% <span className="font-medium text-slate-400">· {item.value}/{item.total}</span></span>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                              <div className={`h-full rounded-full ${item.tone}`} style={{ width: percent + "%" }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-5 flex items-center gap-2 border-t border-white/10 pt-4 text-[10px] leading-4 text-slate-400">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                      Ringkasan tersimpan lokal di browser ini
                    </div>
                  </aside>
                </div>
              </section>

              <section className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
                <Metric icon="◎" label="Terverifikasi" value={verifiedCount} detail="Lolos verifikasi demo" tone="blue"/>
                <Metric icon="⌖" label="Ditugaskan" value={assignedCount} detail="Memiliki lokasi penugasan" tone="violet"/>
                <Metric icon="◉" label="Sedang bertugas" value={activeCount} detail="Check-in demo tercatat" tone="green"/>
                <Metric icon="▤" label="Total laporan" value={reports.length} detail="Seluruh laporan simulasi" tone="gold"/>
              </section>

              <section className="grid gap-4 xl:grid-cols-[1.15fr_.85fr]">
  <Panel>
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 p-4 sm:p-5">
      <div><Eyebrow>Situational map</Eyebrow><h2 className="mt-1 text-lg font-bold text-[#10213d]">Peta operasi DKI Jakarta</h2><p className="mt-1 text-xs text-slate-500">Pilih wilayah untuk memfilter direktori saksi.</p></div>
      <span className="rounded-full bg-amber-50 px-3 py-1 text-[9px] font-extrabold tracking-widest text-amber-800">PETA SKEMATIK · SIMULASI</span>
    </div>
    <div className="p-4 sm:p-5">
      <div className="dkimap-shell" role="group" aria-label="Pilih wilayah pada peta skematik DKI Jakarta">
        <svg className="dkimap-lines" viewBox="0 0 600 360" aria-hidden="true">
          <defs>
            <linearGradient id="dkimap-path" x1="0" x2="1">
              <stop offset="0" stopColor="#5a7e9f" stopOpacity=".2"/>
              <stop offset=".5" stopColor="#d7b653" stopOpacity=".5"/>
              <stop offset="1" stopColor="#5a7e9f" stopOpacity=".2"/>
            </linearGradient>
          </defs>
          <path d="M74 170 C135 105 210 114 270 150 S397 214 520 128" fill="none" stroke="url(#dkimap-path)" strokeWidth="3" strokeDasharray="6 9"/>
          <path d="M90 190 C170 250 225 260 300 214 S420 150 500 214" fill="none" stroke="#5a7e9f" strokeOpacity=".28" strokeWidth="2" strokeDasharray="4 8"/>
          <path d="M260 152 C265 195 304 212 350 220" fill="none" stroke="#d7b653" strokeOpacity=".3" strokeWidth="2"/>
          <circle cx="300" cy="185" r="128" fill="none" stroke="#5a7e9f" strokeOpacity=".10"/>
          <circle cx="300" cy="185" r="86" fill="none" stroke="#5a7e9f" strokeOpacity=".08"/>
        </svg>
        {[
          {city:"Kepulauan Seribu",x:76,y:10,sub:"Utara"},
          {city:"Jakarta Utara",x:48,y:28,sub:"Pesisir utara"},
          {city:"Jakarta Barat",x:20,y:49,sub:"Barat"},
          {city:"Jakarta Pusat",x:49,y:49,sub:"Pusat"},
          {city:"Jakarta Timur",x:78,y:49,sub:"Timur"},
          {city:"Jakarta Selatan",x:51,y:79,sub:"Selatan"},
        ].map((node) => {
          const data = citySummary.find((item) => item.city === node.city);
          const active = cityFilter === node.city;
          return (
            <button
              key={node.city}
              type="button"
              aria-pressed={active}
              onClick={() => setCityFilter((current) => current === node.city ? "" : node.city)}
              className={"dkimap-node" + (active ? " is-selected" : "")}
              style={{left: node.x + "%", top: node.y + "%"}}
              title={"Filter " + node.city}
            >
              <span className="dkimap-node-dot"><span /></span>
              <span className="dkimap-node-label">{node.city}</span>
              <span className="dkimap-node-count">{data?.total ?? 0} saksi</span>
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[10px] leading-5 text-slate-500">Titik hanya penanda skematik antarwilayah, bukan batas administratif, lokasi TPS, atau koordinat GPS.</p>
        <button type="button" onClick={() => setCityFilter("")} disabled={!cityFilter} className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">{cityFilter ? "Hapus filter: " + cityFilter : "Semua wilayah"}</button>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {citySummary.map((item) => (
          <button key={item.city} type="button" onClick={() => setCityFilter((current) => current === item.city ? "" : item.city)} className={"dkimap-region-chip" + (cityFilter === item.city ? " is-selected" : "")}>
            <span><strong>{item.city}</strong><small>{item.active} aktif · {item.total} saksi</small></span>
            <span aria-hidden="true">↗</span>
          </button>
        ))}
      </div>
    </div>
    <div className="border-t border-slate-100 bg-slate-50/80 px-4 py-3 text-[10px] text-slate-400 sm:px-5">Data berasal dari dataset simulasi lokal pada browser ini.</div>
  </Panel>
  <Panel>
    <div className="border-b border-slate-100 p-4 sm:p-5"><Eyebrow>Operational readiness</Eyebrow><h2 className="mt-1 text-lg font-bold text-[#10213d]">Kesiapan operasional</h2><p className="mt-1 text-xs text-slate-500">Indikator yang dihitung dari data saksi demo.</p></div>
    <div className="space-y-4 p-4 sm:p-5">
      {[
        {label:"Verifikasi saksi",value:verifiedCount,total:witnesses.length,tone:"bg-sky-600"},
        {label:"Penugasan wilayah",value:assignedCount,total:witnesses.length,tone:"bg-violet-600"},
        {label:"Check-in tercatat",value:activeCount,total:witnesses.length,tone:"bg-emerald-600"},
      ].map(item=>{const percent=item.total?Math.round(item.value/item.total*100):0;return <div key={item.label}><div className="mb-2 flex items-center justify-between gap-2 text-xs"><span className="font-semibold text-slate-700">{item.label}</span><span className="font-bold tabular-nums text-[#10213d]">{percent}% · {item.value}/{item.total}</span></div><div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className={"h-full rounded-full "+item.tone} style={{width:percent+"%"}}/></div></div>;})}
      <p className="rounded-xl bg-slate-50 p-3 text-[10px] leading-5 text-slate-500">Seluruh angka pada panel ini merupakan sampel demonstrasi, bukan laporan kesiapan pemilu aktual.</p>
    </div>
  </Panel>
</section>

<Panel>
  <div className="border-b border-slate-100 p-4 sm:p-5"><Eyebrow>Workspace launcher</Eyebrow><h2 className="mt-1 text-lg font-bold text-[#10213d]">Akses cepat modul</h2><p className="mt-1 text-xs text-slate-500">Pintasan menuju ruang kerja utama BSNPG ONE.</p></div>
  <div className="grid grid-cols-1 gap-2 p-3 sm:grid-cols-2 sm:gap-3 sm:p-4 xl:grid-cols-3">
    {[
      {label:"AI Assistant",detail:"Analisis dan tanya jawab",href:"/ai-assistant",icon:"✦",tone:"bg-amber-50 text-amber-800"},
      {label:"Personel",detail:"Direktori dan status",href:"/personel",icon:"♙",tone:"bg-sky-50 text-sky-800"},
      {label:"Organisasi",detail:"Unit dan struktur",href:"/organisasi",icon:"⌘",tone:"bg-violet-50 text-violet-800"},
      {label:"BSNPG Academy",detail:"Pelatihan dan pembelajaran",href:"/academy",icon:"▣",tone:"bg-emerald-50 text-emerald-800"},
      {label:"Kegiatan",detail:"Agenda dan program",href:"/kegiatan",icon:"◷",tone:"bg-blue-50 text-blue-800"},
      {label:"Laporan",detail:"Pemantauan tindak lanjut",href:"/laporan",icon:"▤",tone:"bg-rose-50 text-rose-800"},
    ].map(item=><Link key={item.label} href={item.href} className="group relative flex min-h-[76px] min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-3 pr-9 transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md sm:min-h-[84px] sm:px-4">
      <span className={"flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg sm:h-11 sm:w-11 "+item.tone}>{item.icon}</span>
      <span className="min-w-0 flex-1"><span className="block break-words text-sm font-bold leading-tight text-[#10213d]">{item.label}</span><span className="mt-1 block text-xs leading-snug text-slate-500">{item.detail}</span></span>
      <span className="absolute right-3 top-3 text-sm text-slate-300 transition group-hover:text-slate-600" aria-hidden="true">↗</span>
    </Link>)}
  </div>
</Panel>

<Panel>
                  <div className="border-b border-slate-100 p-5"><Eyebrow>Response monitor</Eyebrow><h2 className="mt-1 text-lg font-bold text-[#10213d]">Laporan lapangan terbaru</h2><p className="mt-1 text-xs text-slate-500">Periksa isu dan perbarui status tindak lanjut.</p></div>
                  <div className="divide-y divide-slate-100">{reports.slice(0, 4).map((report) => <ReportItem key={report.id} report={report} witness={witnesses.find((w) => w.id === report.witnessId)} onStatus={(status) => setReports((current) => current.map((item) => item.id === report.id ? { ...item, status } : item))}/>)}</div>
                  <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3"><span className="text-[10px] text-slate-400">{openReports} laporan belum selesai</span><button type="button" onClick={downloadDemoReport} className="text-xs font-bold text-[#9b7714] hover:underline">Ekspor CSV ↗</button></div>
                </Panel>

              <Panel>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5"><div><Eyebrow>Witness registry</Eyebrow><h2 className="mt-1 text-lg font-bold text-[#10213d]">Manajemen Saksi</h2><p className="mt-1 text-xs text-slate-500">Daftar simulasi pendaftar, verifikasi, dan penempatan TPS.</p></div><Button type="button" size="md" onClick={() => { setShowWitnessForm(true); setError(""); }}>＋ Tambah Pendaftar</Button></div>
                <div className="flex flex-col gap-2 border-b border-slate-100 bg-slate-50/70 p-4 sm:flex-row"><input aria-label="Cari saksi" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama, wilayah, atau nomor TPS…" className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-[#c59a2c] focus:ring-2 focus:ring-amber-100"/><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs"><option>Semua status</option>{(["Perlu verifikasi","Terverifikasi","Ditugaskan","Belum check-in","Aktif di TPS","Selesai"] as WitnessStatus[]).map((status) => <option key={status}>{status}</option>)}</select></div>
                <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead className="bg-white text-[9px] font-bold uppercase tracking-[.14em] text-slate-400"><tr><th className="px-5 py-3">Nama saksi</th><th className="px-4 py-3">Wilayah</th><th className="px-4 py-3">TPS</th><th className="px-4 py-3">Koordinator</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Check-in</th><th className="px-5 py-3">Tindakan</th></tr></thead><tbody className="divide-y divide-slate-100">{filteredWitnesses.map((witness) => <tr key={witness.id} className="hover:bg-slate-50/70"><td className="px-5 py-3"><div className="flex items-center gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#eaf0f8] text-[10px] font-extrabold text-[#17365f]">{initials(witness.name)}</div><div><div className="font-bold text-slate-800">{witness.name}</div><div className="mt-0.5 text-[10px] text-slate-400">{witness.phone}</div></div></div></td><td className="px-4 py-3"><div className="font-semibold text-slate-700">{witness.city}</div><div className="mt-0.5 text-[10px] text-slate-400">{witness.district} · {witness.village}</div></td><td className="px-4 py-3 font-bold text-[#17365f]">{witness.tps || "Belum ditetapkan"}</td><td className="px-4 py-3 text-slate-500">{witness.coordinator}</td><td className="px-4 py-3"><StatusPill status={witness.status}/></td><td className="px-4 py-3 text-slate-500">{witness.checkinAt ? formatDate(witness.checkinAt) : "—"}</td><td className="px-5 py-3"><select aria-label={"Ubah status " + witness.name} value={witness.status} onChange={(event) => handleWitnessStatus(witness, event.target.value as WitnessStatus)} className="max-w-[150px] rounded-lg border border-slate-200 bg-white px-2 py-2 text-[10px]"><option>Perlu verifikasi</option><option>Terverifikasi</option><option>Ditugaskan</option><option>Belum check-in</option><option>Aktif di TPS</option><option>Selesai</option></select></td></tr>)}</tbody></table>{filteredWitnesses.length === 0 && <div className="p-8"><Empty text="Tidak ada saksi yang sesuai dengan pencarian." /></div>}</div>
                <div className="border-t border-slate-100 px-5 py-3 text-[10px] text-slate-400">Nomor kontak dimasking pada daftar. Data ini hanya untuk simulasi tampilan dan alur.</div>
              </Panel>

              
            </>
          ) : (
            <section className="mx-auto max-w-4xl space-y-5">
              <div className="overflow-hidden rounded-3xl bg-[#10213d] p-5 text-white shadow-xl shadow-slate-900/10 md:p-7">
                <div className="flex flex-wrap items-start justify-between gap-4"><div><div className="text-[9px] font-extrabold uppercase tracking-[.2em] text-[#f4c542]">Field operations · Demo</div><h2 className="mt-2 text-2xl font-extrabold">Ruang Tugas Saksi</h2><p className="mt-2 max-w-lg text-sm leading-6 text-slate-300">Semua informasi penugasan dan aksi pada halaman ini merupakan simulasi untuk memperagakan alur saksi lapangan.</p></div><div className="rounded-2xl border border-white/10 bg-white/[.06] px-4 py-3"><div className="text-[10px] text-slate-400">Status tugas</div><div className="mt-1 text-sm font-bold text-[#f4c542]">{selectedWitness?.status || "Belum ada tugas"}</div></div></div>
              </div>
              <Panel className="p-5 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3"><div><Eyebrow>Profil penugasan</Eyebrow><h2 className="mt-1 text-lg font-bold text-[#10213d]">Saksi yang sedang melihat portal</h2></div><span className="rounded-full bg-amber-50 px-3 py-1 text-[9px] font-extrabold tracking-widest text-amber-800">SIMULASI</span></div>
                {selectedWitness ? <><label className="mt-4 block text-xs font-semibold text-slate-600">Pilih profil demo<select value={selectedWitness.id} onChange={(event) => setSelectedWitnessId(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm">{witnesses.map((witness) => <option key={witness.id} value={witness.id}>{witness.name} · {witness.tps || "Belum ada TPS"}</option>)}</select></label><div className="mt-4 grid gap-3 sm:grid-cols-2"><InfoBox label="Wilayah" value={selectedWitness.city + " / " + selectedWitness.district}/><InfoBox label="Kelurahan" value={selectedWitness.village}/><InfoBox label="Lokasi penugasan" value={selectedWitness.tps ? "TPS " + selectedWitness.tps : "Belum ditetapkan"}/><InfoBox label="Check-in terakhir" value={formatDate(selectedWitness.checkinAt)}/></div><div className="mt-5 rounded-2xl border border-slate-200 p-4"><div className="flex items-center justify-between gap-3"><div><div className="text-sm font-bold text-[#10213d]">Checklist kesiapan</div><div className="mt-1 text-xs text-slate-500">Tandai setelah persiapan selesai.</div></div><div className="text-lg font-extrabold text-[#10213d]">{checklist.filter(Boolean).length}/3</div></div><div className="mt-4 space-y-3">{["Memahami panduan dan tata tertib tugas","Memastikan perangkat komunikasi tersedia","Memastikan lokasi penugasan sudah benar"].map((label, index) => <label key={label} className="flex cursor-pointer items-center gap-3 text-sm text-slate-700"><input type="checkbox" checked={checklist[index]} onChange={(event) => setChecklist((current) => current.map((value, i) => i === index ? event.target.checked : value))} className="h-4 w-4 rounded border-slate-300 accent-[#17365f]"/><span>{label}</span></label>)}</div><Button type="button" size="lg" onClick={checkIn} disabled={selectedWitness.status === "Aktif di TPS"} className="mt-5 w-full">{selectedWitness.status === "Aktif di TPS" ? "✓ Check-in sudah tercatat" : "⊙ Check-in pada TPS"}</Button><p className="mt-2 text-center text-[10px] text-slate-400">Mode demo · tidak meminta atau merekam koordinat GPS.</p></div></> : <Empty text="Belum ada profil saksi demo."/>}
              </Panel>

              <div className="grid gap-4 sm:grid-cols-2"><button type="button" onClick={() => { setShowReportForm(true); setError(""); }} disabled={!selectedWitness} className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-amber-300"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-lg text-amber-800">＋</div><div className="mt-3 text-sm font-extrabold text-[#10213d]">Buat Laporan Lapangan</div><p className="mt-1 text-xs leading-5 text-slate-500">Laporkan kendala, insiden, atau kebutuhan tindak lanjut.</p></button><div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-lg text-sky-800">▤</div><div className="mt-3 text-sm font-extrabold text-[#10213d]">Panduan dan Dokumen</div><p className="mt-1 text-xs leading-5 text-slate-500">Materi panduan tugas dapat diakses melalui modul Dokumen.</p><Link href="/dokumen" className="mt-3 inline-flex text-xs font-bold text-[#9b7714]">Buka repositori →</Link></div></div>

              <Panel>
                <div className="border-b border-slate-100 p-5"><Eyebrow>Riwayat pengiriman</Eyebrow><h2 className="mt-1 text-lg font-bold text-[#10213d]">Laporan Saya</h2><p className="mt-1 text-xs text-slate-500">Riwayat laporan yang dibuat melalui profil demo terpilih.</p></div>
                <div className="divide-y divide-slate-100">{reports.filter((report) => report.witnessId === selectedWitness?.id).map((report) => <div key={report.id} className="p-5"><div className="flex flex-wrap items-start justify-between gap-2"><div className="text-xs font-bold text-[#10213d]">{report.category} <span className="font-normal text-slate-400">· {formatDate(report.createdAt)}</span></div><StatusBadge status={report.status} /></div><p className="mt-2 text-sm leading-6 text-slate-600">{report.description}</p>{report.attachmentName && <div className="mt-2 text-[10px] text-slate-500">Lampiran demo: {report.attachmentName}</div>}</div>)}{reports.filter((report) => report.witnessId === selectedWitness?.id).length === 0 && <div className="p-8"><Empty text="Belum ada laporan untuk profil ini." /></div>}</div>
              </Panel>
            </section>
          )}
      </section>

      {showWitnessForm && <Modal title="Pendaftaran Saksi Demo" onClose={() => setShowWitnessForm(false)}><form onSubmit={createWitness} className="grid gap-3 sm:grid-cols-2"><Field label="Nama saksi" name="name" required/><Field label="Nomor kontak" name="phone" placeholder="Opsional"/><label className="block text-xs font-semibold text-slate-600 sm:col-span-2">Kota/Kabupaten Administrasi<select name="city" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm">{cities.map((city) => <option key={city}>{city}</option>)}</select></label><Field label="Kecamatan" name="district" required/><Field label="Kelurahan" name="village" required/><Field label="Nomor/ID TPS" name="tps" required placeholder="Mis. DEMO-001"/><div className="flex justify-end gap-2 border-t border-slate-100 pt-4 sm:col-span-2"><button type="button" onClick={() => setShowWitnessForm(false)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-bold">Batal</button><button type="submit" className="rounded-lg bg-[#10213d] px-4 py-2.5 text-xs font-bold text-white">Simpan pendaftar demo</button></div></form></Modal>}
      {showReportForm && selectedWitness && <Modal title="Laporan Lapangan Demo" onClose={() => setShowReportForm(false)}><form onSubmit={submitReport} className="space-y-3"><div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">Profil: <strong>{selectedWitness.name}</strong> · TPS {selectedWitness.tps}</div><label className="block text-xs font-semibold text-slate-600">Kategori<select value={reportCategory} onChange={(event) => setReportCategory(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm">{reportCategories.map((category) => <option key={category}>{category}</option>)}</select></label><label className="block text-xs font-semibold text-slate-600">Prioritas<select value={reportPriority} onChange={(event) => setReportPriority(event.target.value as Priority)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm">{(["Rendah","Sedang","Tinggi","Mendesak"] as Priority[]).map((priority) => <option key={priority}>{priority}</option>)}</select></label><label className="block text-xs font-semibold text-slate-600">Keterangan<textarea name="description" required minLength={8} rows={4} placeholder="Tuliskan kejadian atau kendala secara faktual…" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"/></label><label className="block text-xs font-semibold text-slate-600">Lampiran (opsional)<input type="file" accept="image/*,.pdf" onChange={(event) => setAttachmentName(event.target.files?.[0]?.name || "")} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-normal"/></label><p className="rounded-lg bg-amber-50 px-3 py-2 text-[10px] leading-4 text-amber-900">Mode demo: hanya nama file yang dicatat di browser. File belum diunggah ke penyimpanan server.</p><div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={() => setShowReportForm(false)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-bold">Batal</button><button type="submit" className="rounded-lg bg-[#10213d] px-4 py-2.5 text-xs font-bold text-white">Kirim laporan demo</button></div></form></Modal>}
      <footer className="pt-2 text-center text-[10px] leading-5 text-slate-400">BSNPG ONE · Prototype pemantauan saksi · Data simulasi lokal, bukan data penugasan atau laporan resmi.</footer>
    </div>
  );
}

function Metric({ icon, label, value, detail, tone }: { icon: string; label: string; value: number; detail: string; tone: string }) {
  const semanticTone = tone === "violet" ? "violet" : tone === "green" ? "green" : tone === "gold" ? "gold" : "blue";
  return <MetricCard icon={<span aria-hidden="true">{icon}</span>} label={label} value={value.toLocaleString("id-ID")} detail={detail} tone={semanticTone}/>;
}
function Eyebrow({ children }: { children: React.ReactNode }) {
  return <div className="text-[9px] font-extrabold uppercase tracking-[.19em] text-[#a17c19]">{children}</div>;
}
function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <SectionCard className={className}>{children}</SectionCard>;
}
function Empty({ text }: { text: string }) {
  return <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-xs text-slate-400">{text}</div>;
}
function StatusPill({ status }: { status: WitnessStatus }) {
  return <StatusBadge status={status} />;
}
function InfoBox({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl bg-slate-50 p-3"><div className="text-[9px] font-bold uppercase tracking-widest text-slate-400">{label}</div><div className="mt-1 text-sm font-bold text-[#10213d]">{value}</div></div>;
}
function ReportItem({ report, witness, onStatus }: { report: FieldReport; witness?: Witness; onStatus: (status: ReportStatus) => void }) {
  return <div className="p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><div className="text-xs font-bold text-[#10213d]">{report.category}</div><div className="mt-1 text-[10px] text-slate-400">{witness?.name || "Saksi tidak ditemukan"} · {witness?.tps || "—"} · {formatDate(report.createdAt)}</div></div><StatusBadge status={report.status} /></div><p className="mt-2 text-xs leading-5 text-slate-600">{report.description}</p><div className="mt-3 flex flex-wrap items-center justify-between gap-2"><span className={"rounded-full px-2 py-1 text-[9px] font-bold " + (priorityStyles[report.priority] || "bg-slate-100 text-slate-600")}>Prioritas {report.priority}</span><select aria-label="Ubah status laporan" value={report.status} onChange={(event) => onStatus(event.target.value as ReportStatus)} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px]"><option>Diterima</option><option>Ditinjau</option><option>Perlu informasi</option><option>Ditindaklanjuti</option><option>Selesai</option></select></div></div>;
}
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"><section role="dialog" aria-modal="true" aria-label={title} className="my-auto w-full max-w-xl rounded-2xl bg-white p-5 shadow-2xl md:p-6"><div className="mb-5 flex items-center justify-between gap-3"><h2 className="text-lg font-extrabold text-[#10213d]">{title}</h2><button type="button" onClick={onClose} aria-label="Tutup" className="rounded-lg px-2 py-1 text-xl text-slate-400 hover:bg-slate-100">×</button></div>{children}</section></div>;
}
function Field({ label, name, required = false, placeholder = "" }: { label: string; name: string; required?: boolean; placeholder?: string }) {
  return <label className="block text-xs font-semibold text-slate-600">{label}<input name={name} required={required} placeholder={placeholder} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-[#c59a2c] focus:ring-2 focus:ring-amber-100"/></label>;
}
