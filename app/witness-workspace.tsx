"use client";

import { BSNPGLogo } from "@/components/bsnpg-logo";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { signOut } from "@/app/actions/auth";
import { demoWitnesses, demoFieldReports, demoSeedVersion, type DemoWitness, type DemoFieldReport } from "@/lib/demo-dataset";
import { reportStatusStyles, priorityStyles } from "@/lib/master-data";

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
const statusStyles: Record<WitnessStatus, string> = {
  "Perlu verifikasi": "bg-amber-50 text-amber-800 ring-amber-200",
  "Terverifikasi": "bg-sky-50 text-sky-800 ring-sky-200",
  "Ditugaskan": "bg-violet-50 text-violet-800 ring-violet-200",
  "Belum check-in": "bg-slate-100 text-slate-700 ring-slate-200",
  "Aktif di TPS": "bg-emerald-50 text-emerald-800 ring-emerald-200",
  "Selesai": "bg-teal-50 text-teal-800 ring-teal-200",
};
const reportStyles: Record<ReportStatus, string> = {
  "Diterima": "bg-sky-50 text-sky-800",
  "Ditinjau": "bg-amber-50 text-amber-800",
  "Perlu informasi": "bg-orange-50 text-orange-800",
  "Ditindaklanjuti": "bg-violet-50 text-violet-800",
  "Selesai": "bg-emerald-50 text-emerald-800",
};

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

export function WitnessWorkspace({ email, initialMode = "pengelola" }: { email: string; initialMode?: ViewMode }) {
  const [mode, setMode] = useState<ViewMode>(initialMode);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [witnesses, setWitnesses] = useState<Witness[]>(seedWitnesses);
  const [reports, setReports] = useState<FieldReport[]>(seedReports);
  const [hydrated, setHydrated] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua status");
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
    return matchesQuery && matchesStatus;
  }), [witnesses, search, statusFilter]);
  const citySummary = useMemo(() => cities.map((city) => ({
    city,
    total: witnesses.filter((witness) => witness.city === city).length,
    active: witnesses.filter((witness) => witness.city === city && witness.status === "Aktif di TPS").length,
  })).filter((item) => item.total > 0), [witnesses]);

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

  return (
    <div className="min-h-screen bg-[#f4f6fb] text-slate-800">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] items-center gap-3 px-3 py-3 sm:px-4 md:px-7">
          <button type="button" onClick={() => setDrawerOpen(true)} aria-label="Buka navigasi" aria-expanded={drawerOpen} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-lg text-[#10213d] hover:bg-slate-50 md:hidden">☰</button>
          <Link href="/" className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
            <BSNPGLogo size={42} priority />
            <div className="min-w-0"><div className="truncate text-sm font-extrabold tracking-[.08em] text-[#10213d]">BSNPG <span className="text-[#ba8d17]">ONE</span></div><div className="hidden text-[10px] font-medium tracking-wide text-slate-400 sm:block">WITNESS OPERATIONS PLATFORM</div></div>
          </Link>
          <div className="hidden shrink-0 items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[9px] font-extrabold tracking-[.16em] text-amber-800 sm:flex"><span className="h-1.5 w-1.5 rounded-full bg-amber-500"></span>MODE DEMO</div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden max-w-[180px] truncate text-xs text-slate-500 lg:block">{email || "Akun BSNPG"}</span>
            <form action={signOut}><button type="submit" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Keluar</button></form>
          </div>
        </div>
      </header>
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button type="button" aria-label="Tutup navigasi" onClick={() => setDrawerOpen(false)} className="absolute inset-0 h-full w-full bg-slate-950/45 backdrop-blur-[2px]" />
          <aside className="absolute inset-y-0 left-0 flex w-[min(86vw,320px)] flex-col overflow-y-auto bg-[#f4f6fb] p-4 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5"><BSNPGLogo size={38}/><div><p className="text-sm font-extrabold text-[#10213d]">BSNPG ONE</p><p className="text-[9px] text-slate-400">NAVIGASI UTAMA</p></div></div>
              <button type="button" aria-label="Tutup navigasi" onClick={() => setDrawerOpen(false)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-lg">×</button>
            </div>
            <nav aria-label="Navigasi utama mobile" className="space-y-1">
              <button type="button" onClick={() => { setMode("pengelola"); setDrawerOpen(false); setNotice(""); setError(""); }} className={"flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold "+(mode==="pengelola"?"bg-[#10213d] text-white":"text-slate-600 hover:bg-white")}><span className="w-6 text-center">◈</span>Command Center</button>
              <button type="button" onClick={() => { setMode("saksi"); setDrawerOpen(false); setNotice(""); setError(""); }} className={"flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold "+(mode==="saksi"?"bg-[#10213d] text-white":"text-slate-600 hover:bg-white")}><span className="w-6 text-center">⌖</span>Portal Saksi Lapangan</button>
              <div className="my-3 border-t border-slate-200"/>
              {[{label:"Personel",href:"/personel",icon:"♙"},{label:"Organisasi",href:"/organisasi",icon:"⌘"},{label:"BSNPG Academy",href:"/academy",icon:"▣"},{label:"Kegiatan",href:"/kegiatan",icon:"◷"},{label:"Laporan",href:"/laporan",icon:"▤"},{label:"Dokumen",href:"/dokumen",icon:"▱"}].map(item=><Link key={item.href} href={item.href} onClick={()=>setDrawerOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-600 hover:bg-white"><span className="w-6 text-center">{item.icon}</span>{item.label}</Link>)}
              <div className="my-3 border-t border-slate-200"/>
              <Link href="/ai-assistant" onClick={()=>setDrawerOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-[#10213d] hover:bg-white"><span className="w-6 text-center">✦</span>AI Assistant <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold text-amber-800">AI</span></Link>
            </nav>
            <div className="mt-auto pt-6"><div className="rounded-xl border border-slate-200 bg-white p-3 text-xs leading-5 text-slate-500">Data saksi dan laporan pada akun demo adalah data simulasi lokal.</div></div>
          </aside>
        </div>
      )}
      <div className={"mx-auto grid max-w-[1600px] gap-4 px-3 py-4 sm:px-4 md:gap-5 md:px-7 md:py-7 " + (sidebarCollapsed ? "md:grid-cols-[76px_minmax(0,1fr)]" : "md:grid-cols-[236px_minmax(0,1fr)]")}>
        <aside className="hidden min-w-0 md:block">
          <div className="sticky top-[88px] space-y-4">
            <div className={"rounded-2xl bg-[#10213d] text-white shadow-xl shadow-slate-900/10 "+(sidebarCollapsed?"p-2.5":"p-4")}>
              <div className={"flex items-center "+(sidebarCollapsed?"justify-center":"justify-between gap-2")}>
                {!sidebarCollapsed&&<span className="text-[9px] font-bold uppercase tracking-[.2em] text-[#e7c35e]">Pusat komando</span>}
                <button type="button" onClick={()=>setSidebarCollapsed(value=>!value)} aria-label={sidebarCollapsed?"Perluas sidebar":"Lipat sidebar"} aria-expanded={!sidebarCollapsed} title={sidebarCollapsed?"Perluas sidebar":"Lipat sidebar"} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm text-white/80 transition hover:bg-white/10 hover:text-white">{sidebarCollapsed?"›":"‹"}</button>
              </div>
              {!sidebarCollapsed&&<><div className="mt-2 text-lg font-bold leading-tight">Operasi Saksi<br/>DKI Jakarta</div><div className="mt-3 flex items-center gap-2 text-[10px] text-slate-300"><span className="h-2 w-2 rounded-full bg-emerald-400"/>Prototype interaktif</div></>}
            </div>
            <nav aria-label="Menu modul desktop" className="space-y-1">
              <button type="button" title={sidebarCollapsed?"Command Center":undefined} onClick={()=>{setMode("pengelola");setNotice("");setError("");}} className={"flex w-full items-center rounded-xl py-3 text-left text-sm font-semibold transition "+(sidebarCollapsed?"justify-center px-2":"gap-3 px-3")+(mode==="pengelola"?" bg-[#10213d] text-white shadow-md":" text-slate-500 hover:bg-white hover:text-slate-800")}><span className="w-6 shrink-0 text-center">◈</span>{!sidebarCollapsed&&"Command Center"}</button>
              <button type="button" title={sidebarCollapsed?"Portal Saksi Lapangan":undefined} onClick={()=>{setMode("saksi");setNotice("");setError("");}} className={"flex w-full items-center rounded-xl py-3 text-left text-sm font-semibold transition "+(sidebarCollapsed?"justify-center px-2":"gap-3 px-3")+(mode==="saksi"?" bg-[#10213d] text-white shadow-md":" text-slate-500 hover:bg-white hover:text-slate-800")}><span className="w-6 shrink-0 text-center">⌖</span>{!sidebarCollapsed&&"Portal Saksi Lapangan"}</button>
              <div className="my-3 border-t border-slate-200"/>
              {[{label:"Personel",href:"/personel",icon:"♙"},{label:"Organisasi",href:"/organisasi",icon:"⌘"},{label:"BSNPG Academy",href:"/academy",icon:"▣"},{label:"Kegiatan",href:"/kegiatan",icon:"◷"},{label:"Laporan",href:"/laporan",icon:"▤"},{label:"Dokumen",href:"/dokumen",icon:"▱"}].map(item=><Link key={item.href} href={item.href} title={sidebarCollapsed?item.label:undefined} className={"flex items-center rounded-xl py-3 text-sm font-medium text-slate-500 transition hover:bg-white hover:text-slate-800 "+(sidebarCollapsed?"justify-center px-2":"gap-3 px-3")}><span className="w-6 shrink-0 text-center">{item.icon}</span>{!sidebarCollapsed&&item.label}</Link>)}
              <div className="my-3 border-t border-slate-200"/>
              <Link href="/ai-assistant" title={sidebarCollapsed?"AI Assistant":undefined} className={"flex items-center rounded-xl py-3 text-sm font-semibold text-[#10213d] transition hover:bg-white "+(sidebarCollapsed?"justify-center px-2":"gap-3 px-3")}><span className="w-6 shrink-0 text-center">✦</span>{!sidebarCollapsed&&<>AI Assistant <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold text-amber-800">AI</span></>}</Link>
            </nav>
            {!sidebarCollapsed&&<div className="rounded-xl border border-slate-200 bg-white p-4"><div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Keterangan data</div><p className="mt-2 text-xs leading-5 text-slate-500">Seluruh nama, penugasan TPS, check-in, dan laporan pada halaman ini adalah data simulasi untuk demonstrasi.</p></div>}
          </div>
        </aside>

        <main className="min-w-0 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><div className="text-[10px] font-bold uppercase tracking-[.2em] text-[#9b7714]">{mode === "pengelola" ? "Operational command interface" : "Field witness interface"} · DKI Jakarta</div><h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#10213d] md:text-3xl">{mode === "pengelola" ? "Command Center Saksi" : "Portal Saksi Lapangan"}</h1><p className="mt-1 max-w-2xl text-sm text-slate-500">{mode === "pengelola" ? "Pantau proses seleksi, penempatan, kesiapan, kehadiran, dan laporan saksi pada satu ruang kendali." : "Akses penugasan Anda, lakukan check-in, dan sampaikan laporan lapangan melalui satu portal."}</p></div>
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500"><span className="h-2 w-2 rounded-full bg-emerald-500"></span>{hydrated ? "Demo aktif di browser ini" : "Menyiapkan data demo…"}</div>
          </div>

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
              <section className="relative overflow-hidden rounded-3xl bg-[#10213d] p-5 text-white shadow-xl shadow-slate-900/10 md:p-7">
                <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full border-[38px] border-white/[.035]"></div>
                <div className="relative grid gap-5 lg:grid-cols-[1.2fr_.8fr] lg:items-end">
                  <div><div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#f4c542]/30 bg-[#f4c542]/10 px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-[.18em] text-[#f4c542]">National witness coordination · DKI</div><h2 className="max-w-xl text-2xl font-extrabold leading-tight md:text-3xl">Satu kendali untuk kesiapan saksi di setiap wilayah.</h2><p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">Kelola pendaftaran, verifikasi, penempatan, check-in, dan tindak lanjut laporan lapangan dengan alur yang dapat ditelusuri.</p></div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-2xl border border-white/10 bg-white/[.06] p-4"><div className="text-[10px] text-slate-400">Saksi terdaftar</div><div className="mt-1 text-3xl font-extrabold">{witnesses.length.toLocaleString("id-ID")}</div><div className="mt-1 text-[10px] text-slate-400">Data simulasi</div></div>
                    <div className="rounded-2xl border border-white/10 bg-white/[.06] p-4"><div className="text-[10px] text-slate-400">Laporan terbuka</div><div className="mt-1 text-3xl font-extrabold">{openReports.toLocaleString("id-ID")}</div><div className="mt-1 text-[10px] text-slate-400">Perlu tindak lanjut</div></div>
                  </div>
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
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 p-4 sm:p-5"><div><Eyebrow>Coverage wilayah</Eyebrow><h2 className="mt-1 text-lg font-bold text-[#10213d]">Distribusi penugasan</h2><p className="mt-1 text-xs text-slate-500">Ringkasan berdasarkan wilayah pada data simulasi, bukan peta TPS riil.</p></div><span className="rounded-full bg-amber-50 px-3 py-1 text-[9px] font-extrabold tracking-widest text-amber-800">SIMULASI</span></div>
    <div className="space-y-4 p-4 sm:p-5">{citySummary.length ? citySummary.map((item) => <div key={item.city}><div className="mb-1.5 flex flex-wrap justify-between gap-2 text-xs"><span className="font-semibold text-slate-700">{item.city}</span><span className="text-slate-500">{item.active} aktif / {item.total} saksi</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-[#17365f] to-[#d4aa36]" style={{width:(item.total/Math.max(1,witnesses.length)*100)+"%"}}/></div></div>) : <Empty text="Belum ada penugasan wilayah."/>}</div>
    <div className="border-t border-slate-100 bg-slate-50/80 px-4 py-3 text-[10px] text-slate-400 sm:px-5">Hierarki operasional: Provinsi → Kota/Kabupaten Administrasi → Kecamatan → Kelurahan → TPS.</div>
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
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5"><div><Eyebrow>Witness registry</Eyebrow><h2 className="mt-1 text-lg font-bold text-[#10213d]">Manajemen Saksi</h2><p className="mt-1 text-xs text-slate-500">Daftar simulasi pendaftar, verifikasi, dan penempatan TPS.</p></div><button type="button" onClick={() => { setShowWitnessForm(true); setError(""); }} className="rounded-xl bg-[#10213d] px-4 py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#1b355d]">＋ Tambah Pendaftar</button></div>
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
                {selectedWitness ? <><label className="mt-4 block text-xs font-semibold text-slate-600">Pilih profil demo<select value={selectedWitness.id} onChange={(event) => setSelectedWitnessId(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm">{witnesses.map((witness) => <option key={witness.id} value={witness.id}>{witness.name} · {witness.tps || "Belum ada TPS"}</option>)}</select></label><div className="mt-4 grid gap-3 sm:grid-cols-2"><InfoBox label="Wilayah" value={selectedWitness.city + " / " + selectedWitness.district}/><InfoBox label="Kelurahan" value={selectedWitness.village}/><InfoBox label="Lokasi penugasan" value={selectedWitness.tps ? "TPS " + selectedWitness.tps : "Belum ditetapkan"}/><InfoBox label="Check-in terakhir" value={formatDate(selectedWitness.checkinAt)}/></div><div className="mt-5 rounded-2xl border border-slate-200 p-4"><div className="flex items-center justify-between gap-3"><div><div className="text-sm font-bold text-[#10213d]">Checklist kesiapan</div><div className="mt-1 text-xs text-slate-500">Tandai setelah persiapan selesai.</div></div><div className="text-lg font-extrabold text-[#10213d]">{checklist.filter(Boolean).length}/3</div></div><div className="mt-4 space-y-3">{["Memahami panduan dan tata tertib tugas","Memastikan perangkat komunikasi tersedia","Memastikan lokasi penugasan sudah benar"].map((label, index) => <label key={label} className="flex cursor-pointer items-center gap-3 text-sm text-slate-700"><input type="checkbox" checked={checklist[index]} onChange={(event) => setChecklist((current) => current.map((value, i) => i === index ? event.target.checked : value))} className="h-4 w-4 rounded border-slate-300 accent-[#17365f]"/><span>{label}</span></label>)}</div><button type="button" onClick={checkIn} disabled={selectedWitness.status === "Aktif di TPS"} className="mt-5 w-full rounded-xl bg-[#10213d] px-4 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-slate-900/10 hover:bg-[#1b355d] disabled:cursor-not-allowed disabled:bg-emerald-700">{selectedWitness.status === "Aktif di TPS" ? "✓ Check-in sudah tercatat" : "⊙ Check-in pada TPS"}</button><p className="mt-2 text-center text-[10px] text-slate-400">Mode demo · tidak meminta atau merekam koordinat GPS.</p></div></> : <Empty text="Belum ada profil saksi demo."/>}
              </Panel>

              <div className="grid gap-4 sm:grid-cols-2"><button type="button" onClick={() => { setShowReportForm(true); setError(""); }} disabled={!selectedWitness} className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-amber-300"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-lg text-amber-800">＋</div><div className="mt-3 text-sm font-extrabold text-[#10213d]">Buat Laporan Lapangan</div><p className="mt-1 text-xs leading-5 text-slate-500">Laporkan kendala, insiden, atau kebutuhan tindak lanjut.</p></button><div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-lg text-sky-800">▤</div><div className="mt-3 text-sm font-extrabold text-[#10213d]">Panduan dan Dokumen</div><p className="mt-1 text-xs leading-5 text-slate-500">Materi panduan tugas dapat diakses melalui modul Dokumen.</p><Link href="/dokumen" className="mt-3 inline-flex text-xs font-bold text-[#9b7714]">Buka repositori →</Link></div></div>

              <Panel>
                <div className="border-b border-slate-100 p-5"><Eyebrow>Riwayat pengiriman</Eyebrow><h2 className="mt-1 text-lg font-bold text-[#10213d]">Laporan Saya</h2><p className="mt-1 text-xs text-slate-500">Riwayat laporan yang dibuat melalui profil demo terpilih.</p></div>
                <div className="divide-y divide-slate-100">{reports.filter((report) => report.witnessId === selectedWitness?.id).map((report) => <div key={report.id} className="p-5"><div className="flex flex-wrap items-start justify-between gap-2"><div className="text-xs font-bold text-[#10213d]">{report.category} <span className="font-normal text-slate-400">· {formatDate(report.createdAt)}</span></div><span className={"rounded-full px-2.5 py-1 text-[9px] font-bold " + reportStatusStyles[report.status]}>{report.status}</span></div><p className="mt-2 text-sm leading-6 text-slate-600">{report.description}</p>{report.attachmentName && <div className="mt-2 text-[10px] text-slate-500">Lampiran demo: {report.attachmentName}</div>}</div>)}{reports.filter((report) => report.witnessId === selectedWitness?.id).length === 0 && <div className="p-8"><Empty text="Belum ada laporan untuk profil ini." /></div>}</div>
              </Panel>
            </section>
          )}
        </main>
      </div>

      {showWitnessForm && <Modal title="Pendaftaran Saksi Demo" onClose={() => setShowWitnessForm(false)}><form onSubmit={createWitness} className="grid gap-3 sm:grid-cols-2"><Field label="Nama saksi" name="name" required/><Field label="Nomor kontak" name="phone" placeholder="Opsional"/><label className="block text-xs font-semibold text-slate-600 sm:col-span-2">Kota/Kabupaten Administrasi<select name="city" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm">{cities.map((city) => <option key={city}>{city}</option>)}</select></label><Field label="Kecamatan" name="district" required/><Field label="Kelurahan" name="village" required/><Field label="Nomor/ID TPS" name="tps" required placeholder="Mis. DEMO-001"/><div className="flex justify-end gap-2 border-t border-slate-100 pt-4 sm:col-span-2"><button type="button" onClick={() => setShowWitnessForm(false)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-bold">Batal</button><button type="submit" className="rounded-lg bg-[#10213d] px-4 py-2.5 text-xs font-bold text-white">Simpan pendaftar demo</button></div></form></Modal>}
      {showReportForm && selectedWitness && <Modal title="Laporan Lapangan Demo" onClose={() => setShowReportForm(false)}><form onSubmit={submitReport} className="space-y-3"><div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">Profil: <strong>{selectedWitness.name}</strong> · TPS {selectedWitness.tps}</div><label className="block text-xs font-semibold text-slate-600">Kategori<select value={reportCategory} onChange={(event) => setReportCategory(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm">{["Kendala kehadiran","Kendala logistik","Ketidaksesuaian prosedur","Insiden","Lainnya"].map((category) => <option key={category}>{category}</option>)}</select></label><label className="block text-xs font-semibold text-slate-600">Prioritas<select value={reportPriority} onChange={(event) => setReportPriority(event.target.value as Priority)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm">{(["Rendah","Sedang","Tinggi","Mendesak"] as Priority[]).map((priority) => <option key={priority}>{priority}</option>)}</select></label><label className="block text-xs font-semibold text-slate-600">Keterangan<textarea name="description" required minLength={8} rows={4} placeholder="Tuliskan kejadian atau kendala secara faktual…" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"/></label><label className="block text-xs font-semibold text-slate-600">Lampiran (opsional)<input type="file" accept="image/*,.pdf" onChange={(event) => setAttachmentName(event.target.files?.[0]?.name || "")} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-normal"/></label><p className="rounded-lg bg-amber-50 px-3 py-2 text-[10px] leading-4 text-amber-900">Mode demo: hanya nama file yang dicatat di browser. File belum diunggah ke penyimpanan server.</p><div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={() => setShowReportForm(false)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-bold">Batal</button><button type="submit" className="rounded-lg bg-[#10213d] px-4 py-2.5 text-xs font-bold text-white">Kirim laporan demo</button></div></form></Modal>}
      <footer className="mx-auto max-w-[1600px] px-4 pb-7 pt-1 text-center text-[10px] leading-5 text-slate-400 md:px-7">BSNPG ONE · Prototype pemantauan saksi · Data simulasi lokal, bukan data penugasan atau laporan resmi.</footer>
    </div>
  );
}

function Metric({ icon, label, value, detail, tone }: { icon: string; label: string; value: number; detail: string; tone: string }) {
  const tones: Record<string, string> = { blue: "bg-sky-50 text-sky-800", violet: "bg-violet-50 text-violet-800", green: "bg-emerald-50 text-emerald-800", gold: "bg-amber-50 text-amber-800" };
  return <div className="min-w-0 rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm sm:rounded-2xl sm:p-4"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><div className="text-[10px] font-medium leading-snug text-slate-500 sm:text-xs">{label}</div><div className="mt-1.5 text-2xl font-extrabold tabular-nums tracking-tight text-[#10213d] sm:text-3xl">{value.toLocaleString("id-ID")}</div><div className="mt-1 text-[9px] leading-snug text-slate-400 sm:text-[10px]">{detail}</div></div><div className={"hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl text-base sm:flex " + (tones[tone] || tones.blue)}>{icon}</div></div></div>;
}
function Eyebrow({ children }: { children: React.ReactNode }) {
  return <div className="text-[9px] font-extrabold uppercase tracking-[.19em] text-[#a17c19]">{children}</div>;
}
function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={"overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_5px_24px_rgba(15,23,42,.035)] " + className}>{children}</section>;
}
function Empty({ text }: { text: string }) {
  return <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-xs text-slate-400">{text}</div>;
}
function StatusPill({ status }: { status: WitnessStatus }) {
  return <span className={"inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[9px] font-bold ring-1 ring-inset " + statusStyles[status]}>{status}</span>;
}
function InfoBox({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl bg-slate-50 p-3"><div className="text-[9px] font-bold uppercase tracking-widest text-slate-400">{label}</div><div className="mt-1 text-sm font-bold text-[#10213d]">{value}</div></div>;
}
function ReportItem({ report, witness, onStatus }: { report: FieldReport; witness?: Witness; onStatus: (status: ReportStatus) => void }) {
  return <div className="p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><div className="text-xs font-bold text-[#10213d]">{report.category}</div><div className="mt-1 text-[10px] text-slate-400">{witness?.name || "Saksi tidak ditemukan"} · {witness?.tps || "—"} · {formatDate(report.createdAt)}</div></div><span className={"rounded-full px-2.5 py-1 text-[9px] font-bold " + reportStyles[report.status]}>{report.status}</span></div><p className="mt-2 text-xs leading-5 text-slate-600">{report.description}</p><div className="mt-3 flex flex-wrap items-center justify-between gap-2"><span className={"rounded-full px-2 py-1 text-[9px] font-bold " + (priorityStyles[report.priority] || "bg-slate-100 text-slate-600")}>Prioritas {report.priority}</span><select aria-label="Ubah status laporan" value={report.status} onChange={(event) => onStatus(event.target.value as ReportStatus)} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px]"><option>Diterima</option><option>Ditinjau</option><option>Perlu informasi</option><option>Ditindaklanjuti</option><option>Selesai</option></select></div></div>;
}
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"><section role="dialog" aria-modal="true" aria-label={title} className="my-auto w-full max-w-xl rounded-2xl bg-white p-5 shadow-2xl md:p-6"><div className="mb-5 flex items-center justify-between gap-3"><h2 className="text-lg font-extrabold text-[#10213d]">{title}</h2><button type="button" onClick={onClose} aria-label="Tutup" className="rounded-lg px-2 py-1 text-xl text-slate-400 hover:bg-slate-100">×</button></div>{children}</section></div>;
}
function Field({ label, name, required = false, placeholder = "" }: { label: string; name: string; required?: boolean; placeholder?: string }) {
  return <label className="block text-xs font-semibold text-slate-600">{label}<input name={name} required={required} placeholder={placeholder} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-[#c59a2c] focus:ring-2 focus:ring-amber-100"/></label>;
}
