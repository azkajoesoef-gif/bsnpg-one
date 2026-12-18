"use client";

import { useMemo, useState, type FormEvent } from "react";
import type { DemoWitness } from "@/lib/demo-dataset";

export type TpsDptProgress = {
  id: string;
  tpsId: string;
  dptTotal: number;
  checkedCount: number;
  visitTargetCount: number;
  visitedCount: number;
  verifiedCount: number;
  sourceLabel: string;
  notes: string;
  updatedAt: string;
};

export type TpsNetworkMember = {
  id: string;
  tpsId: string;
  witnessId: string;
  role: "Pengurus BSNPG TPS" | "Anggota BSNPG TPS";
  createdAt: string;
};

export type TpsDecreeMetadata = {
  id: string;
  tpsId: string;
  number: string;
  issueDate: string;
  issuer: "BSNPG Kabupaten/Kota";
  documentName: string;
  recordedAt: string;
};

type TpsOption = {
  id: string;
  city: string;
  district: string;
  village: string;
};

type Mode = "dpt" | "network";

type Props = {
  mode: Mode;
  tps: TpsOption[];
  witnesses: DemoWitness[];
  dptProgress: TpsDptProgress[];
  networkMembers: TpsNetworkMember[];
  decrees: TpsDecreeMetadata[];
  onSaveDpt: (record: TpsDptProgress) => void;
  onAddNetworkMember: (tpsId: string, witnessId: string) => void;
  onRemoveNetworkMember: (memberId: string) => void;
  onSaveDecree: (record: TpsDecreeMetadata) => void;
};

const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-100";
const labelClass = "block text-xs font-semibold text-slate-600";
const primaryButton =
  "inline-flex min-h-10 items-center justify-center rounded-xl bg-[#D7B653] px-4 py-2 text-sm font-bold text-[#14243A] transition hover:bg-[#E7C96B] disabled:cursor-not-allowed disabled:opacity-50";
const eligibleStatuses: DemoWitness["status"][] = [
  "Terverifikasi",
  "Ditugaskan",
  "Belum check-in",
  "Aktif di TPS",
  "Selesai",
];

function createId(prefix: string) {
  return prefix + "-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2, 7).toUpperCase();
}

function formatDate(value: string) {
  if (!value) return "Belum ditentukan";
  const date = new Date(value.length === 10 ? value + "T00:00:00" : value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
}

function NumberField({
  label,
  value,
  onChange,
  min = 0,
  max,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: number;
  max?: number;
}) {
  return (
    <label className={labelClass}>
      {label}
      <input
        className={inputClass}
        type="number"
        min={min}
        max={max}
        step="1"
        inputMode="numeric"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required
      />
    </label>
  );
}

function Stat({ label, value, detail }: { label: string; value: number; detail: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <p className="text-[11px] font-semibold text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-[#172B46]">{value.toLocaleString("id-ID")}</p>
      <p className="mt-1 text-[10px] leading-4 text-slate-400">{detail}</p>
    </div>
  );
}

function TpsLabel({ tps }: { tps: TpsOption }) {
  return <>{tps.id} · {tps.village}, {tps.district} · {tps.city}</>;
}

export function BsnpgTpsWorkflow(props: Props) {
  const {
    mode,
    tps,
    witnesses,
    dptProgress,
    networkMembers,
    decrees,
    onSaveDpt,
    onAddNetworkMember,
    onRemoveNetworkMember,
    onSaveDecree,
  } = props;

  const initialTpsId = tps[0]?.id ?? "";
  const initialDpt = dptProgress.find((item) => item.tpsId === initialTpsId);
  const initialDecree = decrees.find((item) => item.tpsId === initialTpsId);
  const [selectedTpsId, setSelectedTpsId] = useState(initialTpsId);
  const [dptTotal, setDptTotal] = useState(initialDpt ? String(initialDpt.dptTotal) : "");
  const [checkedCount, setCheckedCount] = useState(initialDpt ? String(initialDpt.checkedCount) : "");
  const [visitTargetCount, setVisitTargetCount] = useState(initialDpt ? String(initialDpt.visitTargetCount) : "");
  const [visitedCount, setVisitedCount] = useState(initialDpt ? String(initialDpt.visitedCount) : "");
  const [verifiedCount, setVerifiedCount] = useState(initialDpt ? String(initialDpt.verifiedCount) : "");
  const [sourceLabel, setSourceLabel] = useState(initialDpt?.sourceLabel || "DPT Pemilu 2024 (acuan)");
  const [dptNotes, setDptNotes] = useState(initialDpt?.notes || "");
  const [dptError, setDptError] = useState("");
  const [dptNotice, setDptNotice] = useState("");

  const [candidateId, setCandidateId] = useState("");
  const [networkError, setNetworkError] = useState("");
  const [networkNotice, setNetworkNotice] = useState("");
  const [networkSearch, setNetworkSearch] = useState("");
  const [networkCityFilter, setNetworkCityFilter] = useState("Semua wilayah");
  const [networkRoleFilter, setNetworkRoleFilter] = useState("Semua kategori");
  const [decreeNumber, setDecreeNumber] = useState(initialDecree?.number || "");
  const [decreeDate, setDecreeDate] = useState(initialDecree?.issueDate || "");
  const [decreeDocumentName, setDecreeDocumentName] = useState(initialDecree?.documentName || "");
  const [decreeError, setDecreeError] = useState("");
  const [decreeNotice, setDecreeNotice] = useState("");

  const selectedTps = tps.find((item) => item.id === selectedTpsId);
  const selectedDpt = dptProgress.find((item) => item.tpsId === selectedTpsId);
  const selectedMembers = networkMembers
    .filter((item) => item.tpsId === selectedTpsId)
    .sort((first, second) => first.createdAt.localeCompare(second.createdAt));
  const selectedDecree = decrees.find((item) => item.tpsId === selectedTpsId);
  const networkDirectoryRows = useMemo(() => networkMembers
    .map((member) => ({
      member,
      tpsItem: tps.find((item) => item.id === member.tpsId),
      witness: witnesses.find((item) => item.id === member.witnessId),
      decree: decrees.find((item) => item.tpsId === member.tpsId),
    }))
    .sort((first, second) => {
      const firstCity = first.tpsItem?.city ?? "";
      const secondCity = second.tpsItem?.city ?? "";
      return firstCity.localeCompare(secondCity, "id") ||
        (first.tpsItem?.district ?? "").localeCompare(second.tpsItem?.district ?? "", "id") ||
        (first.tpsItem?.village ?? "").localeCompare(second.tpsItem?.village ?? "", "id") ||
        (first.witness?.name ?? first.member.witnessId).localeCompare(second.witness?.name ?? second.member.witnessId, "id");
    }), [networkMembers, tps, witnesses, decrees]);
  const filteredNetworkRows = networkDirectoryRows.filter(({ member, tpsItem, witness }) => {
    const query = networkSearch.trim().toLocaleLowerCase("id-ID");
    const searchable = [member.tpsId, member.role, witness?.name, witness?.id, witness?.city,
      tpsItem?.city, tpsItem?.district, tpsItem?.village].filter(Boolean).join(" ").toLocaleLowerCase("id-ID");
    return (!query || searchable.includes(query)) &&
      (networkCityFilter === "Semua wilayah" || tpsItem?.city === networkCityFilter) &&
      (networkRoleFilter === "Semua kategori" || member.role === networkRoleFilter);
  });
  const networkCities = Array.from(new Set(tps.map((item) => item.city))).sort((first, second) => first.localeCompare(second, "id"));
  const managerCount = selectedMembers.filter((item) => item.role === "Pengurus BSNPG TPS").length;
  const decreeRegisterRows = [...decrees]
    .sort((first, second) => second.issueDate.localeCompare(first.issueDate))
    .map((decree) => {
      const tpsItem = tps.find((item) => item.id === decree.tpsId);
      const roster = networkMembers.filter((item) => item.tpsId === decree.tpsId);
      return {
        decree,
        tpsItem,
        managers: roster.filter((item) => item.role === "Pengurus BSNPG TPS").length,
        members: roster.filter((item) => item.role === "Anggota BSNPG TPS").length,
      };
    });
  const ordinaryMemberCount = selectedMembers.filter((item) => item.role === "Anggota BSNPG TPS").length;
  const dptTotalNumber = Number(dptTotal);
  const maxCheckedCount = Number.isSafeInteger(dptTotalNumber) && dptTotalNumber > 0
    ? Math.floor(dptTotalNumber * 0.5)
    : 0;

  const witnessById = useMemo(
    () => new Map(witnesses.map((witness) => [witness.id, witness])),
    [witnesses],
  );
  const alreadyInNetwork = useMemo(
    () => new Set(networkMembers.map((item) => item.witnessId)),
    [networkMembers],
  );
  const availableCandidates = useMemo(
    () => witnesses
      .filter((witness) => eligibleStatuses.includes(witness.status) && !alreadyInNetwork.has(witness.id))
      .sort((first, second) => first.name.localeCompare(second.name, "id")),
    [witnesses, alreadyInNetwork],
  );

  const totalDpt = dptProgress.reduce((sum, item) => sum + item.dptTotal, 0);
  const totalChecked = dptProgress.reduce((sum, item) => sum + item.checkedCount, 0);
  const totalVisits = dptProgress.reduce((sum, item) => sum + item.visitedCount, 0);
  const totalVerified = dptProgress.reduce((sum, item) => sum + item.verifiedCount, 0);

  function changeSelectedTps(nextTpsId: string) {
    setSelectedTpsId(nextTpsId);
    const dpt = dptProgress.find((item) => item.tpsId === nextTpsId);
    setDptTotal(dpt ? String(dpt.dptTotal) : "");
    setCheckedCount(dpt ? String(dpt.checkedCount) : "");
    setVisitTargetCount(dpt ? String(dpt.visitTargetCount) : "");
    setVisitedCount(dpt ? String(dpt.visitedCount) : "");
    setVerifiedCount(dpt ? String(dpt.verifiedCount) : "");
    setSourceLabel(dpt?.sourceLabel || "DPT Pemilu 2024 (acuan)");
    setDptNotes(dpt?.notes || "");
    const decree = decrees.find((item) => item.tpsId === nextTpsId);
    setDecreeNumber(decree?.number || "");
    setDecreeDate(decree?.issueDate || "");
    setDecreeDocumentName(decree?.documentName || "");
    setDptError("");
    setDptNotice("");
    setDecreeError("");
    setDecreeNotice("");
    setNetworkError("");
    setNetworkNotice("");
  }

  function saveDpt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const dpt = Number(dptTotal);
    const checked = Number(checkedCount);
    const planned = Number(visitTargetCount);
    const visited = Number(visitedCount);
    const verified = Number(verifiedCount);
    if (!selectedTps) {
      setDptError("Pilih TPS yang sudah tercatat pada master terlebih dahulu.");
      return;
    }
    if ([dpt, checked, planned, visited, verified].some((value) => !Number.isSafeInteger(value) || value < 0)) {
      setDptError("Seluruh jumlah harus berupa bilangan bulat nol atau lebih.");
      return;
    }
    if (dpt < 1) {
      setDptError("Jumlah DPT harus lebih besar dari nol.");
      return;
    }
    const maxAllowed = Math.floor(dpt * 0.5);
    if (checked > maxAllowed) {
      setDptError("Jumlah ceklis melebihi batas materi rapat: maksimal 50% DPT untuk TPS ini (" + maxAllowed.toLocaleString("id-ID") + ").");
      return;
    }
    if (planned > checked || visited > planned || verified > visited) {
      setDptError("Periksa urutan jumlah: target visitasi tidak boleh melebihi ceklis, kunjungan selesai tidak boleh melebihi target, dan hasil terverifikasi tidak boleh melebihi kunjungan selesai.");
      return;
    }
    onSaveDpt({
      id: selectedDpt?.id ?? createId("DPT"),
      tpsId: selectedTps.id,
      dptTotal: dpt,
      checkedCount: checked,
      visitTargetCount: planned,
      visitedCount: visited,
      verifiedCount: verified,
      sourceLabel: sourceLabel.trim() || "DPT Pemilu 2024 (acuan)",
      notes: dptNotes.trim(),
      updatedAt: new Date().toISOString(),
    });
    setDptNotice("Rekap agregat DPT dan visitasi berhasil disimpan pada simulasi lokal.");
    setDptError("");
  }

  function addNetworkMember() {
    if (!selectedTps) {
      setNetworkError("Pilih TPS pada master terlebih dahulu.");
      return;
    }
    if (!candidateId) {
      setNetworkError("Pilih personel/saksi terverifikasi.");
      return;
    }
    if (selectedMembers.some((item) => item.witnessId === candidateId) || alreadyInNetwork.has(candidateId)) {
      setNetworkError("Profil tersebut sudah tercatat dalam jaringan BSNPG TPS.");
      return;
    }
    const candidate = witnessById.get(candidateId);
    if (!candidate || !eligibleStatuses.includes(candidate.status)) {
      setNetworkError("Hanya profil dengan status terverifikasi yang dapat dimasukkan.");
      return;
    }
    onAddNetworkMember(selectedTps.id, candidateId);
    setCandidateId("");
    setNetworkNotice("Profil ditambahkan ke jaringan TPS. Perubahan susunan memerlukan pencatatan ulang metadata SK.");
    setNetworkError("");
    setDecreeNotice("");
  }

  function exportDecreeRegister() {
    const rows = [
      ["TPS", "Kota/Kabupaten", "Kecamatan", "Kelurahan", "Nomor SK", "Tanggal SK", "Pengurus", "Anggota", "Total Personel", "Penerbit", "Nama File Referensi"],
      ...decreeRegisterRows.map(({ decree, tpsItem, managers, members }) => [
        decree.tpsId,
        tpsItem?.city ?? "",
        tpsItem?.district ?? "",
        tpsItem?.village ?? "",
        decree.number,
        decree.issueDate,
        String(managers),
        String(members),
        String(managers + members),
        decree.issuer,
        decree.documentName,
      ]),
    ];
    const csv = "\uFEFF" + rows.map((row) => row.map((value) => '"' + String(value).replace(/"/g, '""') + '"').join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "register-metadata-sk-bsnpg-tps-demo.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportNetworkDirectory() {
    const rows = [
      ["TPS", "Kota/Kabupaten", "Kecamatan", "Kelurahan", "Nama Personel", "ID Profil", "Status Profil", "Kategori Jaringan", "Status Metadata SK", "Nomor SK", "Terdaftar Pada"],
      ...networkDirectoryRows.map(({ member, tpsItem, witness, decree }) => [
        member.tpsId,
        tpsItem?.city ?? "",
        tpsItem?.district ?? "",
        tpsItem?.village ?? "",
        witness?.name ?? "",
        witness?.id ?? member.witnessId,
        witness?.status ?? "Profil tidak ditemukan",
        member.role,
        decree ? "Metadata tercatat" : "Belum dicatat",
        decree?.number ?? "",
        member.createdAt.slice(0, 10),
      ]),
    ];
    const csv = "\uFEFF" + rows.map((row) => row.map((value) => '"' + String(value).replace(/"/g, '""') + '"').join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "database-jaringan-bsnpg-tps-demo.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function saveDecree(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedTps) {
      setDecreeError("Pilih TPS terlebih dahulu.");
      return;
    }
    if (selectedMembers.length === 0) {
      setDecreeError("Susunan jaringan TPS belum memiliki anggota.");
      return;
    }
    if (!decreeNumber.trim() || !decreeDate || !decreeDocumentName.trim()) {
      setDecreeError("Nomor SK, tanggal, dan nama file referensi wajib diisi.");
      return;
    }
    onSaveDecree({
      id: selectedDecree?.id ?? createId("SK"),
      tpsId: selectedTps.id,
      number: decreeNumber.trim(),
      issueDate: decreeDate,
      issuer: "BSNPG Kabupaten/Kota",
      documentName: decreeDocumentName.trim(),
      recordedAt: new Date().toISOString(),
    });
    setDecreeNotice("Metadata referensi SK dicatat pada simulasi. Dokumen belum diunggah atau diterbitkan oleh aplikasi.");
    setDecreeError("");
  }

  if (tps.length === 0) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-bold text-slate-900">Master TPS belum tersedia</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">Tambahkan dan verifikasi master TPS pada tab “Master TPS & Saksi” sebelum mencatat progres DPT, visitasi, atau jaringan BSNPG TPS.</p>
      </section>
    );
  }

  if (mode === "dpt") {
    return (
      <div className="space-y-4">
        <header>
          <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-amber-700">ALUR MATERI BSNPG PUSAT · PERSIAPAN DAN VERIFIKASI</p>
          <h2 className="mt-1 text-lg font-bold text-[#15263D]">Ceklis DPT & Visitasi Wilayah</h2>
          <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-500">Rekap jumlah per TPS untuk alur cetak/buka DPT acuan 2024, ceklis, dan kunjungan verifikasi. Alur ini tidak menyimpan nama pemilih, NIK, alamat rumah, atau preferensi politik.</p>
        </header>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-950">
          <strong>Batas sesuai materi rapat:</strong> jumlah ceklis maksimal 50% dari total DPT pada masing-masing TPS. Batas dihitung otomatis menggunakan pembulatan ke bawah. Gunakan angka agregat; jangan masukkan daftar pemilih individual ke preview ini.
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="Total DPT tercatat" value={totalDpt} detail="Akumulasi TPS dengan rekap DPT" />
          <Stat label="Ceklis agregat" value={totalChecked} detail="Dibandingkan dengan batas 50% per TPS" />
          <Stat label="Visitasi selesai" value={totalVisits} detail="Kunjungan wilayah tercatat" />
          <Stat label="Hasil terverifikasi" value={totalVerified} detail="Rekap hasil verifikasi agregat" />
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Input rekap per TPS</h3>
              <p className="mt-1 text-xs text-slate-500">Pencatatan jumlah tanpa identitas pemilih atau rincian alamat rumah.</p>
            </div>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-semibold text-slate-600">MODE SIMULASI</span>
          </div>
          <form onSubmit={saveDpt} className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <label className={labelClass + " sm:col-span-2 xl:col-span-3"}>
              Pilih TPS
              <select className={inputClass} aria-label="Pilih TPS rekap DPT" value={selectedTpsId} onChange={(event) => changeSelectedTps(event.target.value)}>
                {tps.map((item) => <option key={item.id} value={item.id}><TpsLabel tps={item} /></option>)}
              </select>
            </label>
            <NumberField label="Jumlah DPT pada TPS" value={dptTotal} onChange={setDptTotal} min={1} />
            <NumberField label="Jumlah yang diceklis" value={checkedCount} onChange={setCheckedCount} max={maxCheckedCount} />
            <NumberField label="Target visitasi dari daftar ceklis" value={visitTargetCount} onChange={setVisitTargetCount} max={Number(checkedCount) || 0} />
            <NumberField label="Visitasi selesai" value={visitedCount} onChange={setVisitedCount} max={Number(visitTargetCount) || 0} />
            <NumberField label="Hasil verifikasi" value={verifiedCount} onChange={setVerifiedCount} max={Number(visitedCount) || 0} />
            <label className={labelClass}>
              Sumber rekap
              <input className={inputClass} value={sourceLabel} onChange={(event) => setSourceLabel(event.target.value)} placeholder="DPT Pemilu 2024 (acuan)" />
            </label>
            <label className={labelClass + " sm:col-span-2 xl:col-span-3"}>
              Catatan agregat (opsional)
              <textarea className={inputClass + " min-h-20"} value={dptNotes} onChange={(event) => setDptNotes(event.target.value)} placeholder="Catat kendala atau ringkasan administratif, tanpa data pribadi pemilih." />
            </label>
            <div className="sm:col-span-2 xl:col-span-3 flex flex-wrap items-center gap-3">
              <button type="submit" className={primaryButton}>Simpan rekap DPT & visitasi</button>
              <span className="text-[11px] text-slate-500">Batas ceklis TPS terpilih: {maxCheckedCount.toLocaleString("id-ID")} dari {dptTotalNumber > 0 ? dptTotalNumber.toLocaleString("id-ID") : "—"} DPT.</span>
            </div>
          </form>
          {(dptError || dptNotice) && <p role={dptError ? "alert" : "status"} className={"mt-3 rounded-lg px-3 py-2 text-xs " + (dptError ? "bg-rose-50 text-rose-800" : "bg-emerald-50 text-emerald-800")}>{dptError || dptNotice}</p>}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h3 className="text-sm font-bold text-slate-900">Rekap progres per TPS</h3><p className="mt-1 text-xs text-slate-500">Urutan kerja: DPT → ceklis → target visitasi → kunjungan → verifikasi.</p></div>
            <span className="text-xs text-slate-500">{dptProgress.length} TPS memiliki rekap</span>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-xs">
              <thead><tr className="border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-400"><th className="px-3 py-3">TPS / wilayah</th><th className="px-3 py-3">DPT</th><th className="px-3 py-3">Ceklis / batas 50%</th><th className="px-3 py-3">Visitasi</th><th className="px-3 py-3">Terverifikasi</th><th className="px-3 py-3">Sumber</th></tr></thead>
              <tbody>
                {dptProgress.map((item) => {
                  const tpsItem = tps.find((candidate) => candidate.id === item.tpsId);
                  const cap = Math.floor(item.dptTotal * 0.5);
                  const percent = cap > 0 ? Math.min(100, Math.round(item.checkedCount / cap * 100)) : 0;
                  return <tr key={item.tpsId} className="border-b border-slate-100 last:border-0">
                    <td className="px-3 py-3 font-semibold text-slate-800">{item.tpsId}<span className="block font-normal text-[10px] text-slate-400">{tpsItem ? tpsItem.village + ", " + tpsItem.district + " · " + tpsItem.city : "TPS tidak tersedia"}</span></td>
                    <td className="px-3 py-3 tabular-nums">{item.dptTotal.toLocaleString("id-ID")}</td>
                    <td className="px-3 py-3"><strong className="tabular-nums">{item.checkedCount.toLocaleString("id-ID")} / {cap.toLocaleString("id-ID")}</strong><div className="mt-1.5 h-1.5 w-28 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-amber-500" style={{ width: percent + "%" }} /></div></td>
                    <td className="px-3 py-3 tabular-nums">{item.visitedCount.toLocaleString("id-ID")} / {item.visitTargetCount.toLocaleString("id-ID")}</td>
                    <td className="px-3 py-3 tabular-nums">{item.verifiedCount.toLocaleString("id-ID")}</td>
                    <td className="px-3 py-3 text-slate-500">{item.sourceLabel}</td>
                  </tr>;
                })}
              </tbody>
            </table>
            {dptProgress.length === 0 && <p className="py-8 text-center text-xs text-slate-500">Belum ada rekap DPT. Pilih TPS dan masukkan jumlah agregat untuk memulai.</p>}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <header>
        <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-amber-700">ALUR MATERI BSNPG PUSAT · PEMBENTUKAN JARINGAN DAN ADMINISTRASI</p>
        <h2 className="mt-1 text-lg font-bold text-[#15263D]">Jaringan BSNPG TPS & Register SK</h2>
        <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-500">Susun daftar pengurus dan anggota BSNPG TPS dari profil yang sudah terverifikasi. Struktur jaringan ini merupakan register operasional, bukan perubahan bagan organisasi BSNPG DKI.</p>
      </header>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-950">
        <strong>Acuan materi rapat:</strong> 10 personel pertama dicatat sebagai Pengurus BSNPG TPS; personel berikutnya sebagai Anggota BSNPG TPS. Metadata SK dikelola melalui sisi administrasi BSNPG Kabupaten/Kota. Preview ini tidak menerbitkan SK dan tidak menerapkan pembatasan akses berbasis jabatan.
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="TPS pada master" value={tps.length} detail="Cakupan TPS periode simulasi" />
        <Stat label="TPS dengan jaringan" value={new Set(networkMembers.map((item) => item.tpsId)).size} detail="Memiliki minimal satu personel" />
        <Stat label="Pengurus BSNPG TPS" value={networkMembers.filter((item) => item.role === "Pengurus BSNPG TPS").length} detail="Target 10 orang per TPS" />
        <Stat label="Anggota BSNPG TPS" value={networkMembers.filter((item) => item.role === "Anggota BSNPG TPS").length} detail="Personel di luar 10 pengurus" />
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={labelClass}>
            Pilih TPS
            <select className={inputClass} aria-label="Pilih TPS jaringan" value={selectedTpsId} onChange={(event) => changeSelectedTps(event.target.value)}>
              {tps.map((item) => <option key={item.id} value={item.id}><TpsLabel tps={item} /></option>)}
            </select>
          </label>
          <div className="rounded-xl bg-slate-50 px-3 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Komposisi jaringan TPS terpilih</p>
            <div className="mt-2 flex flex-wrap items-end gap-4">
              <div><strong className="text-xl text-[#172B46]">{managerCount}/10</strong><span className="ml-1 text-[10px] text-slate-500">Pengurus</span></div>
              <div><strong className="text-xl text-[#172B46]">{ordinaryMemberCount}</strong><span className="ml-1 text-[10px] text-slate-500">Anggota</span></div>
              <div><strong className="text-xl text-[#172B46]">{selectedMembers.length}</strong><span className="ml-1 text-[10px] text-slate-500">Total</span></div>
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-slate-200 p-4">
          <h3 className="text-sm font-bold text-slate-900">Tambahkan personel terverifikasi</h3>
          <p className="mt-1 text-xs leading-5 text-slate-500">Sumber pilihan berasal dari register saksi yang telah terverifikasi. Setiap profil hanya dapat dimasukkan ke satu jaringan TPS dalam simulasi.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
            <label className={labelClass}>
              Profil terverifikasi
              <select className={inputClass} aria-label="Pilih personel jaringan TPS" value={candidateId} onChange={(event) => setCandidateId(event.target.value)}>
                <option value="">Pilih profil</option>
                {availableCandidates.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.status} · {item.city}</option>)}
              </select>
            </label>
            <div className="flex items-end">
              <button type="button" className={primaryButton} disabled={!candidateId} onClick={addNetworkMember}>{managerCount < 10 ? "Tambahkan sebagai Pengurus" : "Tambahkan sebagai Anggota"}</button>
            </div>
          </div>
          {managerCount >= 10 && <p className="mt-2 text-[11px] text-amber-700">Kuota 10 pengurus telah terpenuhi. Personel berikutnya akan dicatat sebagai anggota.</p>}
          {(networkError || networkNotice) && <p role={networkError ? "alert" : "status"} className={"mt-3 rounded-lg px-3 py-2 text-xs " + (networkError ? "bg-rose-50 text-rose-800" : "bg-emerald-50 text-emerald-800")}>{networkError || networkNotice}</p>}
        </div>

        <div className="mt-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-bold text-slate-900">Susunan jaringan TPS</h3><span className="text-xs text-slate-500">{selectedMembers.length} personel</span></div>
          <div className="mt-3 overflow-x-auto">
            <table aria-label="Susunan personel jaringan TPS terpilih" className="w-full min-w-[560px] text-left text-xs">
              <thead><tr className="border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-400"><th className="px-3 py-3">No.</th><th className="px-3 py-3">Nama</th><th className="px-3 py-3">Kategori jaringan</th><th className="px-3 py-3">Status administrasi</th><th className="px-3 py-3">Aksi</th></tr></thead>
              <tbody>
                {selectedMembers.map((member, index) => {
                  const person = witnessById.get(member.witnessId);
                  return <tr key={member.id} className="border-b border-slate-100 last:border-0">
                    <td className="px-3 py-3 tabular-nums text-slate-400">{index + 1}</td>
                    <td className="px-3 py-3 font-semibold text-slate-800">{person?.name ?? member.witnessId}<span className="block font-normal text-[10px] text-slate-400">{person?.id ?? "Profil referensi"}</span></td>
                    <td className="px-3 py-3"><span className={"rounded-full border px-2 py-1 text-[10px] font-semibold " + (member.role === "Pengurus BSNPG TPS" ? "border-amber-200 bg-amber-50 text-amber-800" : "border-slate-200 bg-slate-50 text-slate-600")}>{member.role}</span></td>
                    <td className="px-3 py-3 text-slate-500">{selectedDecree ? "Termuat pada metadata SK" : "Belum dicatat pada SK"}</td>
                    <td className="px-3 py-3"><button type="button" className="text-[10px] font-semibold text-rose-600 hover:underline" aria-label={"Lepas dari jaringan " + (person?.name ?? member.witnessId)} onClick={() => onRemoveNetworkMember(member.id)}>Lepas</button></td>
                  </tr>;
                })}
              </tbody>
            </table>
            {selectedMembers.length === 0 && <p className="py-8 text-center text-xs text-slate-500">Belum ada personel dalam jaringan TPS terpilih.</p>}
          </div>
        </div>
      </section>

      <section aria-labelledby="bsnpg-tps-network-directory-title" className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 id="bsnpg-tps-network-directory-title" className="text-sm font-bold text-slate-900">Database Jaringan BSNPG TPS · Seluruh Wilayah</h3>
            <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-500">Direktori pemeliharaan roster per TPS. Cari personel atau kode TPS, filter wilayah dan kategori jaringan, lalu buka kembali TPS untuk memperbarui susunannya.</p>
          </div>
          <button type="button" className={primaryButton} onClick={exportNetworkDirectory} disabled={networkDirectoryRows.length === 0}>Ekspor database jaringan CSV</button>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(170px,.4fr)_minmax(190px,.45fr)]">
          <label className={labelClass}>Cari nama personel, ID, TPS, atau wilayah
            <input className={inputClass} aria-label="Cari basis data jaringan BSNPG TPS" value={networkSearch} onChange={(event) => setNetworkSearch(event.target.value)} placeholder="Contoh: TPS-001 atau nama personel" />
          </label>
          <label className={labelClass}>Filter kota/kabupaten
            <select className={inputClass} aria-label="Filter kota basis data jaringan" value={networkCityFilter} onChange={(event) => setNetworkCityFilter(event.target.value)}>
              <option>Semua wilayah</option>
              {networkCities.map((city) => <option key={city}>{city}</option>)}
            </select>
          </label>
          <label className={labelClass}>Kategori jaringan
            <select className={inputClass} aria-label="Filter kategori jaringan BSNPG TPS" value={networkRoleFilter} onChange={(event) => setNetworkRoleFilter(event.target.value)}>
              <option>Semua kategori</option>
              <option>Pengurus BSNPG TPS</option>
              <option>Anggota BSNPG TPS</option>
            </select>
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span><strong className="text-slate-800">{filteredNetworkRows.length}</strong> dari {networkDirectoryRows.length} personel jaringan</span>
          <span>Data lokal simulasi · bukan daftar pemilih</span>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table aria-label="Database personel jaringan BSNPG TPS seluruh wilayah" className="w-full min-w-[900px] text-left text-xs">
            <thead><tr className="border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-400"><th className="px-3 py-3">TPS / wilayah</th><th className="px-3 py-3">Nama personel</th><th className="px-3 py-3">Kategori</th><th className="px-3 py-3">Status profil</th><th className="px-3 py-3">Metadata SK</th><th className="px-3 py-3">Terdaftar</th><th className="px-3 py-3">Aksi</th></tr></thead>
            <tbody>
              {filteredNetworkRows.map(({ member, tpsItem, witness, decree }) => (
                <tr key={member.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-3 py-3 font-semibold text-slate-800">{member.tpsId}<span className="block font-normal text-[10px] text-slate-400">{tpsItem ? tpsItem.village + ", " + tpsItem.district + " · " + tpsItem.city : "Wilayah tidak tersedia"}</span></td>
                  <td className="px-3 py-3 font-semibold text-slate-800">{witness?.name ?? member.witnessId}<span className="block font-normal text-[10px] text-slate-400">{witness?.id ?? "Profil referensi tidak ditemukan"}</span></td>
                  <td className="px-3 py-3 text-slate-600">{member.role}</td>
                  <td className="px-3 py-3 text-slate-600">{witness?.status ?? "Tidak ditemukan"}</td>
                  <td className="px-3 py-3 text-slate-600">{decree ? "Metadata SK tercatat" : "Belum dicatat pada SK"}</td>
                  <td className="px-3 py-3 text-slate-500">{formatDate(member.createdAt)}</td>
                  <td className="px-3 py-3"><button type="button" className="font-semibold text-[#8a6800] hover:underline" aria-label={"Kelola TPS " + member.tpsId} onClick={() => changeSelectedTps(member.tpsId)}>Kelola TPS</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredNetworkRows.length === 0 && <p className="py-8 text-center text-xs text-slate-500">{networkDirectoryRows.length === 0 ? "Belum ada personel pada database jaringan. Tambahkan personel terverifikasi dari roster TPS." : "Tidak ada personel jaringan yang cocok dengan pencarian dan filter."}</p>}
        </div>
        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] leading-5 text-amber-950">Pemeliharaan database pada preview ini mencakup pencarian, filter, pembukaan ulang roster, dan ekspor CSV. Perubahan hanya tersimpan pada browser ini. Sinkronisasi 2029, akun lintas tingkat, dan pembatasan akses produksi belum aktif.</p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Register administrasi SK BSNPG TPS</h3>
          <p className="mt-1 text-xs leading-5 text-slate-500">Pencatatan metadata referensi SK oleh BSNPG Kabupaten/Kota. Nama file hanya menjadi referensi administrasi; file tidak diunggah dan tidak dibuat oleh aplikasi.</p>
        </div>
        <form onSubmit={saveDecree} className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <label className={labelClass}>Nomor SK<input className={inputClass} aria-label="Nomor SK BSNPG TPS" value={decreeNumber} onChange={(event) => setDecreeNumber(event.target.value)} required /></label>
          <label className={labelClass}>Tanggal SK<input className={inputClass} aria-label="Tanggal SK BSNPG TPS" type="date" value={decreeDate} onChange={(event) => setDecreeDate(event.target.value)} required /></label>
          <label className={labelClass}>Penerbit<input className={inputClass + " bg-slate-50"} value="BSNPG Kabupaten/Kota" readOnly /></label>
          <label className={labelClass + " sm:col-span-2 xl:col-span-3"}>Nama file referensi SK (metadata saja)<input className={inputClass} aria-label="Nama file referensi SK" value={decreeDocumentName} onChange={(event) => setDecreeDocumentName(event.target.value)} placeholder="Contoh: SK-BSNPG-TPS-001.pdf" required /></label>
          <div className="sm:col-span-2 xl:col-span-3 flex flex-wrap items-center gap-3">
            <button className={primaryButton} type="submit" disabled={selectedMembers.length === 0}>Catat metadata SK</button>
            {selectedDecree && <span className="text-[11px] text-emerald-700">Metadata tercatat · {selectedDecree.number} · {formatDate(selectedDecree.issueDate)}</span>}
          </div>
        </form>
        {(decreeError || decreeNotice) && <p role={decreeError ? "alert" : "status"} className={"mt-3 rounded-lg px-3 py-2 text-xs " + (decreeError ? "bg-rose-50 text-rose-800" : "bg-emerald-50 text-emerald-800")}>{decreeError || decreeNotice}</p>}
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] leading-5 text-slate-600">
          Materi rapat menyebut SK dipegang pada tingkat BSNPG Kabupaten/Kota. Area ini merupakan register preview untuk administrator, bukan akses anggota TPS. Pembatasan akses produksi harus diterapkan melalui autentikasi, otorisasi, dan RLS sebelum digunakan dengan data sebenarnya.
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Rekap seluruh metadata SK BSNPG Kabupaten/Kota</h3>
            <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-500">Register konsolidasi per TPS untuk administrasi BSNPG Kabupaten/Kota. Rekap ini memuat referensi nomor/tanggal SK dan jumlah personel yang tercatat, bukan salinan atau dokumen SK resmi.</p>
          </div>
          <button type="button" className={primaryButton} onClick={exportDecreeRegister} disabled={decreeRegisterRows.length === 0}>Ekspor rekap metadata CSV</button>
        </div>
        <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
          <span><strong className="text-slate-800">{decreeRegisterRows.length}</strong> SK metadata tercatat</span>
          <span><strong className="text-slate-800">{decreeRegisterRows.reduce((sum, row) => sum + row.managers, 0)}</strong> pengurus</span>
          <span><strong className="text-slate-800">{decreeRegisterRows.reduce((sum, row) => sum + row.members, 0)}</strong> anggota</span>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table aria-label="Register konsolidasi metadata SK BSNPG TPS seluruh wilayah" className="w-full min-w-[850px] text-left text-xs">
            <thead><tr className="border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-400"><th className="px-3 py-3">TPS / wilayah</th><th className="px-3 py-3">Nomor SK</th><th className="px-3 py-3">Tanggal</th><th className="px-3 py-3">Pengurus</th><th className="px-3 py-3">Anggota</th><th className="px-3 py-3">Penerbit</th><th className="px-3 py-3">Referensi file</th></tr></thead>
            <tbody>
              {decreeRegisterRows.map(({ decree, tpsItem, managers, members }) => (
                <tr key={decree.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-3 py-3 font-semibold text-slate-800">{decree.tpsId}<span className="block font-normal text-[10px] text-slate-400">{tpsItem ? tpsItem.village + ", " + tpsItem.district + " · " + tpsItem.city : "Wilayah tidak tersedia"}</span></td>
                  <td className="px-3 py-3 font-semibold text-slate-700">{decree.number}</td>
                  <td className="px-3 py-3 text-slate-600">{formatDate(decree.issueDate)}</td>
                  <td className="px-3 py-3 tabular-nums">{managers}</td>
                  <td className="px-3 py-3 tabular-nums">{members}</td>
                  <td className="px-3 py-3 text-slate-500">{decree.issuer}</td>
                  <td className="px-3 py-3 text-slate-500">{decree.documentName}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {decreeRegisterRows.length === 0 && <p className="py-8 text-center text-xs text-slate-500">Belum ada metadata SK yang tercatat. Setelah roster TPS disetujui dan metadata referensi SK dimasukkan, seluruh record akan muncul dalam rekap ini.</p>}
        </div>
        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] leading-5 text-amber-950"><strong>Catatan administrasi:</strong> materi rapat menyebut rekap seluruh SK menjadi dokumen resmi BSNPG Kabupaten/Kota. Ekspor di preview ini hanya register metadata CSV untuk bahan konsolidasi; format dokumen resmi, pengesahan, tanda tangan, dan kewenangan penerbitan tetap mengikuti prosedur BSNPG yang berlaku.</p>
      </section>
    </div>
  );
}
