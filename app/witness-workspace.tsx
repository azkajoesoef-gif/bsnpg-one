"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { demoWitnesses, demoFieldReports, demoSeedVersion, type DemoWitness, type DemoFieldReport } from "@/lib/demo-dataset";
import { reportCategories, priorityStyles } from "@/lib/master-data";
import { Button, MetricCard, PageHeader, SectionCard, StatusBadge } from "@/components/ui";
import { JakartaOperationalMap } from "@/app/jakarta-operational-map";
import { InputField, InputFlowModal, InputReview, InputSelect, InputTextarea, type InputFlowStep } from "@/app/input-flow";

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
  const [showManageWitnessForm, setShowManageWitnessForm] = useState(false);
  const [managedWitnessId, setManagedWitnessId] = useState<string | null>(null);
  const [showReportForm, setShowReportForm] = useState(false);
  const [selectedWitnessId, setSelectedWitnessId] = useState(seedWitnesses[0].id);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [checklist, setChecklist] = useState([false, false, false]);
  const [reportCategory, setReportCategory] = useState("Kendala kehadiran");
  const [reportPriority, setReportPriority] = useState<Priority>("Sedang");
  const [reportDescription, setReportDescription] = useState("");
  const [attachmentName, setAttachmentName] = useState("");
  const [witnessName, setWitnessName] = useState("");
  const [witnessPhone, setWitnessPhone] = useState("");
  const [witnessCity, setWitnessCity] = useState(cities[0]);
  const [witnessDistrict, setWitnessDistrict] = useState("");
  const [witnessVillage, setWitnessVillage] = useState("");
  const [witnessTps, setWitnessTps] = useState("");
  const [manageName, setManageName] = useState("");
  const [managePhone, setManagePhone] = useState("");
  const [manageCity, setManageCity] = useState(cities[0]);
  const [manageDistrict, setManageDistrict] = useState("");
  const [manageVillage, setManageVillage] = useState("");
  const [manageTps, setManageTps] = useState("");
  const [manageCoordinator, setManageCoordinator] = useState("");
  const [manageStatus, setManageStatus] = useState<WitnessStatus>("Perlu verifikasi");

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

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      if (params.get("buat") !== "1" || mode !== "pengelola") return;

      setWitnessName("");
      setWitnessPhone("");
      setWitnessCity(cities[0]);
      setWitnessDistrict("");
      setWitnessVillage("");
      setWitnessTps("");
      setShowWitnessForm(true);
      setError("");

      params.delete("buat");
      const query = params.toString();
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + (query ? "?" + query : "") + window.location.hash
      );
    }, 0);

    return () => window.clearTimeout(timer);
  }, [mode]);

  const selectedWitness = witnesses.find((witness) => witness.id === selectedWitnessId) ?? witnesses[0];
  const activeCount = witnesses.filter((witness) => witness.status === "Aktif di TPS").length;
  const assignedCount = witnesses.filter((witness) => ["Ditugaskan", "Belum check-in", "Aktif di TPS", "Selesai"].includes(witness.status)).length;
  const verifiedCount = witnesses.filter((witness) => ["Terverifikasi", "Ditugaskan", "Belum check-in", "Aktif di TPS", "Selesai"].includes(witness.status)).length;
  const openReports = reports.filter((report) => report.status !== "Selesai").length;
  const filteredWitnesses = useMemo(() => witnesses.filter((witness) => {
    const query = search.trim().toLocaleLowerCase("id-ID");
    const matchesQuery = !query || [witness.name, witness.phone, witness.city, witness.district, witness.village, witness.tps, witness.coordinator].join(" ").toLocaleLowerCase("id-ID").includes(query);
    const matchesStatus = statusFilter === "Semua status" || witness.status === statusFilter;
    const matchesCity = !cityFilter || witness.city === cityFilter;
    return matchesQuery && matchesStatus && matchesCity;
  }), [witnesses, search, statusFilter, cityFilter]);
  const citySummary = useMemo(() => cities.map((city) => {
    const cityWitnesses = witnesses.filter((witness) => witness.city === city);
    const cityWitnessIds = new Set(cityWitnesses.map((witness) => witness.id));
    return {
      city,
      total: cityWitnesses.length,
      active: cityWitnesses.filter((witness) => witness.status === "Aktif di TPS").length,
      openReports: reports.filter((report) => cityWitnessIds.has(report.witnessId) && report.status !== "Selesai").length,
    };
  }), [witnesses, reports]);

  function updateWitness(witnessId: string, patch: Partial<Witness>) {
    setWitnesses((current) => current.map((witness) => witness.id === witnessId ? { ...witness, ...patch } : witness));
  }
  function createWitness(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = witnessName.trim();
    const district = witnessDistrict.trim();
    const village = witnessVillage.trim();
    if (!name || !district || !village) {
      setError("Lengkapi nama dan wilayah administrasi sebelum melanjutkan.");
      return;
    }
    const item: Witness = {
      id: id(),
      name,
      phone: witnessPhone.trim() || "Belum diisi",
      city: witnessCity,
      district,
      village,
      tps: witnessTps.trim() ? witnessTps.trim().toUpperCase() : null,
      status: "Perlu verifikasi",
      checkinAt: null,
      coordinator: "Belum ditetapkan",
    };
    setWitnesses((current) => [item, ...current]);
    setSelectedWitnessId(item.id);
    setShowWitnessForm(false);
    setWitnessName(""); setWitnessPhone(""); setWitnessDistrict(""); setWitnessVillage(""); setWitnessTps("");
    setNotice("Pendaftar simulasi berhasil ditambahkan. Penugasan dan TPS dapat dilengkapi pada tahap berikutnya.");
    setError("");
  }
  function openManageWitness(witness: Witness) {
    setManagedWitnessId(witness.id);
    setManageName(witness.name);
    setManagePhone(witness.phone === "Belum diisi" ? "" : witness.phone);
    setManageCity(witness.city);
    setManageDistrict(witness.district);
    setManageVillage(witness.village);
    setManageTps(witness.tps ?? "");
    setManageCoordinator(witness.coordinator === "Belum ditetapkan" ? "" : witness.coordinator);
    setManageStatus(witness.status);
    setError("");
    setShowManageWitnessForm(true);
  }

  function saveManagedWitness(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const current = witnesses.find((witness) => witness.id === managedWitnessId);
    if (!current) {
      setError("Profil saksi tidak ditemukan. Muat ulang daftar lalu coba kembali.");
      return;
    }
    const name = manageName.trim();
    const district = manageDistrict.trim();
    const village = manageVillage.trim();
    const tps = manageTps.trim().toUpperCase();
    const coordinator = manageCoordinator.trim();
    if (!name || !district || !village) {
      setError("Nama, kecamatan, dan kelurahan wajib dilengkapi.");
      return;
    }
    const needsAssignment = ["Ditugaskan", "Belum check-in", "Aktif di TPS", "Selesai"].includes(manageStatus);
    if (needsAssignment && (!tps || !coordinator)) {
      setError("Status penugasan membutuhkan nomor TPS dan koordinator yang sudah ditetapkan.");
      return;
    }
    if (manageStatus === "Ditugaskan" && current.status === "Perlu verifikasi") {
      setError("Lakukan verifikasi terlebih dahulu sebelum menetapkan penugasan.");
      return;
    }
    if (manageStatus === "Belum check-in" && current.status === "Perlu verifikasi") {
      setError("Pendaftar harus diverifikasi dan ditugaskan sebelum masuk tahap check-in.");
      return;
    }
    if (manageStatus === "Aktif di TPS" && !current.checkinAt) {
      setError("Status Aktif di TPS hanya dapat dihasilkan melalui proses check-in pada Portal Saksi.");
      return;
    }
    if (manageStatus === "Selesai" && !current.checkinAt) {
      setError("Status Selesai membutuhkan riwayat check-in terlebih dahulu.");
      return;
    }

    updateWitness(current.id, {
      name,
      phone: managePhone.trim() || "Belum diisi",
      city: manageCity,
      district,
      village,
      tps: tps || null,
      coordinator: coordinator || "Belum ditetapkan",
      status: manageStatus,
    });
    setSelectedWitnessId(current.id);
    setShowManageWitnessForm(false);
    setManagedWitnessId(null);
    setNotice("Profil, wilayah, dan penugasan " + name + " diperbarui pada data simulasi lokal.");
    setError("");
  }

  function handleWitnessStatus(witness: Witness, status: WitnessStatus) {
    if (status === "Ditugaskan" || status === "Belum check-in") {
      if (witness.status === "Perlu verifikasi") {
        setNotice("Saksi harus diverifikasi terlebih dahulu sebelum ditugaskan.");
        return;
      }
      if (!witness.tps || !witness.coordinator || witness.coordinator === "Belum ditetapkan") {
        setNotice("Lengkapi nomor TPS dan koordinator melalui tindakan Ubah / Atur sebelum mengubah status penugasan.");
        return;
      }
    }
    if (status === "Aktif di TPS" && witness.status !== "Aktif di TPS") {
      setNotice("Status Aktif di TPS hanya dicatat melalui proses check-in saksi.");
      return;
    }
    if (status === "Selesai" && !witness.checkinAt) {
      setNotice("Saksi belum memiliki riwayat check-in. Status Selesai belum dapat dipilih.");
      return;
    }
    updateWitness(witness.id, { status });
    setNotice("Status " + witness.name + " diubah menjadi " + status + " pada data demo.");
  }
  function checkIn() {
    if (!selectedWitness) return;
    if (!selectedWitness.tps || !selectedWitness.coordinator || selectedWitness.coordinator === "Belum ditetapkan") {
      setError("Penugasan belum lengkap. Hubungi pengelola untuk menetapkan TPS dan koordinator.");
      return;
    }
    if (selectedWitness.status !== "Ditugaskan" && selectedWitness.status !== "Belum check-in") {
      setError("Check-in hanya dapat dilakukan setelah status saksi ditugaskan.");
      return;
    }
    if (checklist.some((item) => !item)) {
      setError("Selesaikan seluruh checklist persiapan sebelum melakukan check-in.");
      return;
    }
    const stamp = new Date().toISOString();
    updateWitness(selectedWitness.id, { status: "Aktif di TPS", checkinAt: stamp });
    setError("");
    setNotice("Check-in demo tercatat pada " + formatDate(stamp) + ". Lokasi GPS tidak direkam dalam mode ini.");
  }
  function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedWitness) return;
    const description = reportDescription.trim();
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
    setAttachmentName(""); setReportDescription("");
    setNotice("Laporan simulasi berhasil dibuat dan tersimpan pada browser ini; belum dikirim ke server.");
    setError("");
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
  const canCheckIn = Boolean(
    selectedWitness &&
    selectedWitness.tps &&
    selectedWitness.coordinator &&
    selectedWitness.coordinator !== "Belum ditetapkan" &&
    (selectedWitness.status === "Ditugaskan" || selectedWitness.status === "Belum check-in") &&
    checklist.every(Boolean)
  );
  const readinessMetrics = [
    { label: "Verifikasi", value: verifiedCount, total: witnesses.length, tone: "bg-[#d7b653]" },
    { label: "Penugasan", value: assignedCount, total: witnesses.length, tone: "bg-[#9b8bd3]" },
    { label: "Check-in", value: activeCount, total: witnesses.length, tone: "bg-[#54c8a4]" },
  ];

  const witnessSteps: InputFlowStep[] = [
    { label: "Identitas", title: "Identitas pendaftar", description: "Catat nama dan kontak. Kontak dapat dilengkapi kembali saat verifikasi.", content: <div className="input-flow-grid">
      <InputField label="Nama lengkap" value={witnessName} onChange={setWitnessName} required placeholder="Nama pendaftar"/>
      <InputField label="Nomor kontak" value={witnessPhone} onChange={setWitnessPhone} placeholder="08xxxxxxxxxx"/>
    </div> },
    { label: "Wilayah", title: "Wilayah administrasi", description: "Pilih wilayah tempat pendaftar akan diproses. TPS belum wajib ditetapkan pada tahap pendaftaran.", content: <div className="space-y-4">
      <InputSelect label="Kota / kabupaten administrasi" value={witnessCity} onChange={(value) => { setWitnessCity(value); setWitnessDistrict(""); setWitnessVillage(""); }} options={[...cities]} required/>
      <div className="input-flow-grid">
        <InputField label="Kecamatan" value={witnessDistrict} onChange={setWitnessDistrict} required placeholder="Nama kecamatan"/>
        <InputField label="Kelurahan" value={witnessVillage} onChange={setWitnessVillage} required placeholder="Nama kelurahan"/>
      </div>
      <p className="text-[9px] leading-5 text-slate-500">Nama kecamatan dan kelurahan dicatat sebagai isian simulasi. Daftar master wilayah resmi akan ditentukan sebelum integrasi data riil.</p>
      <InputField label="Nomor / ID TPS" value={witnessTps} onChange={setWitnessTps} placeholder="Belum ditetapkan" help="Opsional. Dapat diisi ketika penugasan dibuat."/>
    </div> },
    { label: "Periksa", title: "Periksa pendaftaran", description: "Pendaftar baru akan berstatus Perlu verifikasi. Penugasan dan check-in dilakukan pada tahap berikutnya.", content: <InputReview rows={[
      ["Nama", witnessName], ["Nomor kontak", witnessPhone || "Belum diisi"], ["Kota / kabupaten", witnessCity],
      ["Kecamatan", witnessDistrict], ["Kelurahan", witnessVillage], ["TPS", witnessTps || "Belum ditetapkan"], ["Status awal", "Perlu verifikasi"],
    ]}/> },
  ];

  const managedWitnessSteps: InputFlowStep[] = [
    {
      label: "Identitas",
      title: "Profil saksi",
      description: "Perbarui nama dan kontak pendaftar. Perubahan hanya tersimpan pada data simulasi lokal.",
      content: <div className="input-flow-grid">
        <InputField label="Nama lengkap" value={manageName} onChange={setManageName} required placeholder="Nama saksi"/>
        <InputField label="Nomor kontak" value={managePhone} onChange={setManagePhone} placeholder="08xxxxxxxxxx"/>
      </div>,
    },
    {
      label: "Wilayah",
      title: "Wilayah dan penugasan",
      description: "Lengkapi lokasi administrasi, nomor TPS, dan koordinator. TPS dan koordinator wajib tersedia sebelum saksi ditugaskan.",
      content: <div className="space-y-4">
        <InputSelect label="Kota / kabupaten administrasi" value={manageCity} onChange={setManageCity} options={[...cities]} required/>
        <div className="input-flow-grid">
          <InputField label="Kecamatan" value={manageDistrict} onChange={setManageDistrict} required placeholder="Nama kecamatan"/>
          <InputField label="Kelurahan" value={manageVillage} onChange={setManageVillage} required placeholder="Nama kelurahan"/>
          <InputField label="Nomor / ID TPS" value={manageTps} onChange={setManageTps} placeholder="Belum ditetapkan" help="Wajib diisi untuk penugasan."/>
          <InputField label="Koordinator" value={manageCoordinator} onChange={setManageCoordinator} placeholder="Nama / ID koordinator" help="Wajib diisi untuk penugasan."/>
        </div>
      </div>,
    },
    {
      label: "Periksa",
      title: "Status dan tinjauan akhir",
      description: "Status Aktif di TPS hanya dihasilkan dari check-in pada Portal Saksi, bukan diubah secara manual.",
      content: <div className="space-y-4">
        <InputSelect
          label="Status saksi"
          value={manageStatus}
          onChange={(value) => setManageStatus(value as WitnessStatus)}
          options={["Perlu verifikasi", "Terverifikasi", "Ditugaskan", "Belum check-in", "Aktif di TPS", "Selesai"]}
          required
        />
        <InputReview rows={[
          ["Nama", manageName],
          ["Kontak", managePhone || "Belum diisi"],
          ["Wilayah", [manageCity, manageDistrict, manageVillage].filter(Boolean).join(" / ")],
          ["TPS", manageTps || "Belum ditetapkan"],
          ["Koordinator", manageCoordinator || "Belum ditetapkan"],
          ["Status", manageStatus],
        ]}/>
      </div>,
    },
  ];

  const fieldReportSteps: InputFlowStep[] = [
    { label: "Klasifikasi", title: "Kategori dan prioritas", description: "Tentukan jenis masalah dan tingkat urgensi awal.", content: <div className="input-flow-grid">
      <InputSelect label="Kategori laporan" value={reportCategory} onChange={setReportCategory} options={[...reportCategories]} required/>
      <InputSelect label="Prioritas" value={reportPriority} onChange={(value) => setReportPriority(value as Priority)} options={["Rendah","Sedang","Tinggi","Mendesak"]} required/>
    </div> },
    { label: "Uraian", title: "Keterangan dan lampiran", description: "Tuliskan kejadian secara faktual. Lampiran pada demo hanya mencatat nama file.", content: <div className="space-y-4">
      <InputTextarea label="Keterangan laporan" value={reportDescription} onChange={setReportDescription} required minLength={8} rows={5} placeholder="Jelaskan kejadian, waktu, kondisi, dan tindak lanjut yang diperlukan." help="Minimal 8 karakter. Hindari dugaan yang belum terverifikasi."/>
      <label className="input-flow-field"><span>Lampiran (opsional)</span><input type="file" accept="image/*,.pdf" onChange={(event) => setAttachmentName(event.target.files?.[0]?.name || "")}/><small>{attachmentName ? "Nama file: " + attachmentName + ". Konten tidak diunggah pada mode simulasi." : "Pilih foto atau PDF untuk mencatat nama lampiran saja."}</small></label>
    </div> },
    { label: "Periksa", title: "Periksa laporan", description: "Laporan akan tercatat dengan status awal Diterima dan terkait dengan profil yang sedang dipilih.", content: <InputReview rows={[
      ["Profil", selectedWitness?.name ?? "—"], ["Wilayah", selectedWitness ? [selectedWitness.city, selectedWitness.district, selectedWitness.village].join(" / ") : "—"],
      ["TPS", selectedWitness?.tps ?? "Belum ditetapkan"], ["Kategori", reportCategory], ["Prioritas", reportPriority],
      ["Keterangan", reportDescription], ["Lampiran", attachmentName || "Tidak ada"], ["Status awal", "Diterima"],
    ]}/> },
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
                      <button type="button" onClick={() => { setWitnessName(""); setWitnessPhone(""); setWitnessCity(cities[0]); setWitnessDistrict(""); setWitnessVillage(""); setWitnessTps(""); setShowWitnessForm(true); setError(""); }} className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[#d7b653] px-4 py-2.5 text-xs font-extrabold text-[#10213d] transition hover:bg-[#e7c96e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3d77c] focus-visible:ring-offset-2 focus-visible:ring-offset-[#10213d]">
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

              <section className="grid items-start gap-4 xl:grid-cols-[1.15fr_.85fr]">
  <Panel>
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 p-4 sm:p-5">
      <div>
        <Eyebrow>Peta operasional</Eyebrow>
        <h2 className="mt-1 text-lg font-bold text-[#10213d]">Wilayah operasi DKI Jakarta</h2>
        <p className="mt-1 text-xs text-slate-500">Pilih bidang wilayah pada peta untuk menyaring direktori saksi dan melihat rekapnya.</p>
      </div>
      <span className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[9px] font-extrabold tracking-widest text-amber-800">DATA DEMONSTRASI</span>
    </div>
    <div className="p-4 sm:p-5">
      <div className="jakarta-ops-layout">
        <div className="jakarta-ops-map-column">
          <JakartaOperationalMap
            citySummary={citySummary}
            selectedCity={cityFilter}
            onSelectCity={(city) => setCityFilter((current) => current === city ? "" : city)}
          />
          <p className="mt-3 text-[10px] leading-5 text-slate-500">
            Klik wilayah pada peta atau daftar di samping. Daftar saksi di bawah akan mengikuti pilihan tersebut.
          </p>
        </div>
        <aside className="jakarta-ops-region-panel" aria-label="Ringkasan data per wilayah">
          <div className="jakarta-ops-region-heading">
            <strong>Rekap wilayah</strong>
            <span>{cityFilter ? "1 wilayah dipilih" : "6 wilayah administrasi"}</span>
          </div>
          {citySummary.map((item, index) => {
            const selected = cityFilter === item.city;
            return (
              <button
                key={item.city}
                type="button"
                aria-pressed={selected}
                onClick={() => setCityFilter((current) => current === item.city ? "" : item.city)}
                className={"jakarta-ops-region-row" + (selected ? " is-selected" : "")}
              >
                <span className="jakarta-ops-region-index">{String(index + 1).padStart(2, "0")}</span>
                <span className="jakarta-ops-region-main">
                  <strong>{item.city}</strong>
                  <small>{item.total} saksi · {item.active} aktif</small>
                  <small>{item.openReports} laporan belum selesai</small>
                </span>
                <span className="jakarta-ops-region-total">{item.total}</span>
              </button>
            );
          })}
          <button
            type="button"
            className="jakarta-ops-reset"
            onClick={() => setCityFilter("")}
            disabled={!cityFilter}
          >
            Tampilkan seluruh wilayah
          </button>
          <p className="jakarta-ops-region-note">
            Angka berasal dari dataset simulasi lokal, bukan data lapangan aktual.
          </p>
        </aside>
      </div>
    </div>
    <div className="border-t border-slate-100 bg-slate-50/80 px-4 py-3 text-[10px] leading-5 text-slate-500 sm:px-5">
      Batas administrasi kelurahan: Portal GIS Pemerintah Provinsi DKI Jakarta. Basemap: © OpenStreetMap contributors. Titik saksi/TPS belum ditampilkan karena dataset belum memiliki koordinat tervalidasi.
    </div>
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
                <div className="flex flex-col gap-2 border-b border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:flex-wrap">
                  <input aria-label="Cari saksi" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama, wilayah, nomor TPS, koordinator…" className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-[#c59a2c] focus:ring-2 focus:ring-amber-100"/>
                  <select aria-label="Filter wilayah saksi" value={cityFilter} onChange={(event) => setCityFilter(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs"><option value="">Semua wilayah</option>{cities.map((city) => <option key={city}>{city}</option>)}</select>
                  <select aria-label="Filter status saksi" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs"><option>Semua status</option>{(["Perlu verifikasi","Terverifikasi","Ditugaskan","Belum check-in","Aktif di TPS","Selesai"] as WitnessStatus[]).map((status) => <option key={status}>{status}</option>)}</select>
                  <span className="self-center text-[10px] text-slate-500">{filteredWitnesses.length} dari {witnesses.length} saksi</span>
                </div>
                <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead className="bg-white text-[9px] font-bold uppercase tracking-[.14em] text-slate-400"><tr><th className="px-5 py-3">Nama saksi</th><th className="px-4 py-3">Wilayah</th><th className="px-4 py-3">TPS</th><th className="px-4 py-3">Koordinator</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Check-in</th><th className="px-5 py-3">Tindakan</th></tr></thead><tbody className="divide-y divide-slate-100">{filteredWitnesses.map((witness) => <tr key={witness.id} className="hover:bg-slate-50/70"><td className="px-5 py-3"><div className="flex items-center gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#eaf0f8] text-[10px] font-extrabold text-[#17365f]">{initials(witness.name)}</div><div><div className="font-bold text-slate-800">{witness.name}</div><div className="mt-0.5 text-[10px] text-slate-400">{witness.phone}</div></div></div></td><td className="px-4 py-3"><div className="font-semibold text-slate-700">{witness.city}</div><div className="mt-0.5 text-[10px] text-slate-400">{witness.district} · {witness.village}</div></td><td className="px-4 py-3 font-bold text-[#17365f]">{witness.tps || "Belum ditetapkan"}</td><td className="px-4 py-3 text-slate-500">{witness.coordinator}</td><td className="px-4 py-3"><StatusPill status={witness.status}/></td><td className="px-4 py-3 text-slate-500">{witness.checkinAt ? formatDate(witness.checkinAt) : "—"}</td><td className="px-5 py-3"><div className="flex min-w-[155px] flex-col gap-2"><select aria-label={"Ubah status " + witness.name} value={witness.status} onChange={(event) => handleWitnessStatus(witness, event.target.value as WitnessStatus)} className="max-w-[155px] rounded-lg border border-slate-200 bg-white px-2 py-2 text-[10px]"><option>Perlu verifikasi</option><option>Terverifikasi</option><option>Ditugaskan</option><option>Belum check-in</option><option>Aktif di TPS</option><option>Selesai</option></select><button type="button" onClick={() => openManageWitness(witness)} className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[10px] font-bold text-[#17365f] hover:border-[#c59a2c]" aria-label={"Ubah profil dan penugasan " + witness.name}>Ubah / Atur</button></div></td></tr>)}</tbody></table>{filteredWitnesses.length === 0 && <div className="p-8"><Empty text="Tidak ada saksi yang sesuai dengan pencarian." /></div>}</div>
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
                {selectedWitness ? <><label className="mt-4 block text-xs font-semibold text-slate-600">Pilih profil demo<select value={selectedWitness.id} onChange={(event) => { setSelectedWitnessId(event.target.value); setChecklist([false, false, false]); setError(""); }} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm">{witnesses.map((witness) => <option key={witness.id} value={witness.id}>{witness.name} · {witness.tps || "Belum ada TPS"}</option>)}</select></label><div className="mt-4 grid gap-3 sm:grid-cols-2"><InfoBox label="Wilayah" value={selectedWitness.city + " / " + selectedWitness.district}/><InfoBox label="Kelurahan" value={selectedWitness.village}/><InfoBox label="Lokasi penugasan" value={selectedWitness.tps ? "TPS " + selectedWitness.tps : "Belum ditetapkan"}/><InfoBox label="Koordinator" value={selectedWitness.coordinator}/><InfoBox label="Check-in terakhir" value={formatDate(selectedWitness.checkinAt)}/></div><div className="mt-5 rounded-2xl border border-slate-200 p-4"><div className="flex items-center justify-between gap-3"><div><div className="text-sm font-bold text-[#10213d]">Checklist kesiapan</div><div className="mt-1 text-xs text-slate-500">Tandai setelah persiapan selesai.</div></div><div className="text-lg font-extrabold text-[#10213d]">{checklist.filter(Boolean).length}/3</div></div><div className="mt-4 space-y-3">{["Memahami panduan dan tata tertib tugas","Memastikan perangkat komunikasi tersedia","Memastikan lokasi penugasan sudah benar"].map((label, index) => <label key={label} className="flex cursor-pointer items-center gap-3 text-sm text-slate-700"><input type="checkbox" checked={checklist[index]} onChange={(event) => setChecklist((current) => current.map((value, i) => i === index ? event.target.checked : value))} className="h-4 w-4 rounded border-slate-300 accent-[#17365f]"/><span>{label}</span></label>)}</div><Button type="button" size="lg" onClick={checkIn} disabled={!canCheckIn && selectedWitness.status !== "Aktif di TPS" && selectedWitness.status !== "Selesai"} className="mt-5 w-full">{selectedWitness.status === "Aktif di TPS" || selectedWitness.status === "Selesai" ? "✓ Check-in sudah tercatat" : "⊙ Check-in pada TPS"}</Button>
                  <p className="mt-2 text-center text-[10px] text-slate-500">{selectedWitness.status === "Aktif di TPS" || selectedWitness.status === "Selesai" ? "Check-in tercatat · GPS tidak direkam pada mode simulasi." : !selectedWitness.tps || !selectedWitness.coordinator || selectedWitness.coordinator === "Belum ditetapkan" ? "Menunggu pengelola melengkapi TPS dan koordinator." : selectedWitness.status !== "Ditugaskan" && selectedWitness.status !== "Belum check-in" ? "Saksi harus berstatus Ditugaskan sebelum check-in." : checklist.some((item) => !item) ? "Lengkapi ketiga checklist untuk mengaktifkan check-in." : "Seluruh persyaratan terpenuhi. Check-in tersedia."}</p></div></> : <Empty text="Belum ada profil saksi demo."/>}
              </Panel>

              <div className="grid gap-4 sm:grid-cols-2"><button type="button" onClick={() => { setReportCategory("Kendala kehadiran"); setReportPriority("Sedang"); setReportDescription(""); setAttachmentName(""); setShowReportForm(true); setError(""); }} disabled={!selectedWitness} className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-amber-300"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-lg text-amber-800">＋</div><div className="mt-3 text-sm font-extrabold text-[#10213d]">Buat Laporan Lapangan</div><p className="mt-1 text-xs leading-5 text-slate-500">Laporkan kendala, insiden, atau kebutuhan tindak lanjut.</p></button><div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-lg text-sky-800">▤</div><div className="mt-3 text-sm font-extrabold text-[#10213d]">Panduan dan Dokumen</div><p className="mt-1 text-xs leading-5 text-slate-500">Materi panduan tugas dapat diakses melalui modul Dokumen.</p><Link href="/dokumen" className="mt-3 inline-flex text-xs font-bold text-[#9b7714]">Buka repositori →</Link></div></div>

              <Panel>
                <div className="border-b border-slate-100 p-5"><Eyebrow>Riwayat pengiriman</Eyebrow><h2 className="mt-1 text-lg font-bold text-[#10213d]">Laporan Saya</h2><p className="mt-1 text-xs text-slate-500">Riwayat laporan yang dibuat melalui profil demo terpilih.</p></div>
                <div className="divide-y divide-slate-100">{reports.filter((report) => report.witnessId === selectedWitness?.id).map((report) => <div key={report.id} className="p-5"><div className="flex flex-wrap items-start justify-between gap-2"><div className="text-xs font-bold text-[#10213d]">{report.category} <span className="font-normal text-slate-400">· {formatDate(report.createdAt)}</span></div><StatusBadge status={report.status} /></div><p className="mt-2 text-sm leading-6 text-slate-600">{report.description}</p>{report.attachmentName && <div className="mt-2 text-[10px] text-slate-500">Lampiran demo: {report.attachmentName}</div>}</div>)}{reports.filter((report) => report.witnessId === selectedWitness?.id).length === 0 && <div className="p-8"><Empty text="Belum ada laporan untuk profil ini." /></div>}</div>
              </Panel>
            </section>
          )}
      </section>

      {showWitnessForm && <InputFlowModal title="Pendaftaran saksi" description="Lengkapi identitas dan wilayah. Penempatan TPS dapat dilakukan setelah verifikasi." steps={witnessSteps} onClose={() => setShowWitnessForm(false)} onSubmit={createWitness} submitLabel="Simpan pendaftar demo"/>}
      {showManageWitnessForm && <InputFlowModal title="Ubah profil dan penugasan saksi" description="Perbarui identitas, wilayah, TPS, koordinator, dan status sesuai tahapan operasional." steps={managedWitnessSteps} onClose={() => { setShowManageWitnessForm(false); setManagedWitnessId(null); setError(""); }} onSubmit={saveManagedWitness} submitLabel="Simpan perubahan demo"/>}
      {showReportForm && selectedWitness && <InputFlowModal title="Buat laporan lapangan" description="Pilih kategori, jelaskan kejadian, lalu periksa ringkasan sebelum mengirim." steps={fieldReportSteps} onClose={() => setShowReportForm(false)} onSubmit={submitReport} submitLabel="Kirim laporan demo"/>}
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
