"use client";

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  demoSeedVersion,
  demoWitnesses,
  type DemoWitness,
} from "@/lib/demo-dataset";
import {
  BsnpgTpsWorkflow,
  type TpsDptProgress,
  type TpsNetworkMember,
  type TpsDecreeMetadata,
} from "./bsnpg-tps-workflow";

type PeriodStatus = "Draft" | "Persiapan" | "Berlangsung" | "Selesai";
type SourceType = "Laporan saksi" | "Dokumen rekap internal" | "Dokumen resmi penyelenggara";
type ReviewStatus = "Dikirim" | "Ditinjau" | "Perlu klarifikasi" | "Diperiksa internal";

type ElectionPeriod = {
  name: string;
  type: string;
  region: string;
  status: PeriodStatus;
  startDate: string;
  endDate: string;
};

type TpsRecord = {
  id: string;
  city: string;
  district: string;
  village: string;
  address: string;
  createdAt: string;
};

type WitnessAssignment = {
  id: string;
  tpsId: string;
  witnessId: string;
  role: "Saksi utama" | "Saksi pendamping";
  assignedAt: string;
};

type ResultRecord = {
  id: string;
  tpsId: string;
  sourceType: SourceType;
  dpt: number;
  hadir: number;
  valid: number;
  invalid: number;
  sourceRef: string;
  notes: string;
  status: ReviewStatus;
  createdAt: string;
  updatedAt: string;
};

type AuditEntry = {
  id: string;
  action: string;
  detail: string;
  createdAt: string;
};

type WorkspaceState = {
  period: ElectionPeriod;
  tps: TpsRecord[];
  assignments: WitnessAssignment[];
  results: ResultRecord[];
  audit: AuditEntry[];
  dptProgress: TpsDptProgress[];
  networkMembers: TpsNetworkMember[];
  decrees: TpsDecreeMetadata[];
};

type Tab = "overview" | "tps" | "dpt" | "network" | "results" | "review" | "coverage";

const STORE_KEY = "bsnpg-one-election-workspace-" + demoSeedVersion;
const WITNESS_STORE_KEY = "bsnpg-one-witness-demo-" + demoSeedVersion;
const eligibleStatuses: DemoWitness["status"][] = [
  "Terverifikasi",
  "Ditugaskan",
  "Belum check-in",
  "Aktif di TPS",
  "Selesai",
];

const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-100";
const labelClass = "block text-xs font-semibold text-slate-600";
const buttonPrimary =
  "inline-flex min-h-10 items-center justify-center rounded-xl bg-[#D7B653] px-4 py-2 text-sm font-bold text-[#14243A] transition hover:bg-[#E7C96B] disabled:cursor-not-allowed disabled:opacity-50";
const buttonSecondary =
  "inline-flex min-h-9 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

function makeId(prefix: string) {
  return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
}

function makeAudit(action: string, detail: string): AuditEntry {
  return { id: makeId("AUD"), action, detail, createdAt: new Date().toISOString() };
}

function makeSeedState(witnesses: DemoWitness[]): WorkspaceState {
  const qualified = witnesses.filter(
    (witness) => witness.tps && eligibleStatuses.includes(witness.status),
  );
  const tpsById = new Map<string, TpsRecord>();
  qualified.forEach((witness) => {
    const id = witness.tps as string;
    if (!tpsById.has(id)) {
      tpsById.set(id, {
        id,
        city: witness.city,
        district: witness.district,
        village: witness.village,
        address: "",
        createdAt: new Date().toISOString(),
      });
    }
  });

  return {
    period: {
      name: "Simulasi Pemilu DKI Jakarta",
      type: "Simulasi internal",
      region: "DKI Jakarta",
      status: "Persiapan",
      startDate: "",
      endDate: "",
    },
    tps: Array.from(tpsById.values()),
    assignments: qualified.map((witness) => ({
      id: "ASN-" + witness.id,
      tpsId: witness.tps as string,
      witnessId: witness.id,
      role: "Saksi utama",
      assignedAt: new Date().toISOString(),
    })),
    results: [],
    dptProgress: [],
    networkMembers: [],
    decrees: [],
    audit: [
      makeAudit(
        "Workspace dibuat",
        "Data TPS dan penugasan awal berasal dari dataset saksi simulasi.",
      ),
    ],
  };
}

function readWitnesses(): DemoWitness[] {
  try {
    const raw = window.localStorage.getItem(WITNESS_STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { witnesses?: DemoWitness[] };
      if (Array.isArray(parsed.witnesses)) return parsed.witnesses;
    }
  } catch (error) {
    console.warn("Data saksi simulasi tidak dapat dibaca.", error);
  }
  return demoWitnesses;
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  });
}

function statusClass(status: string) {
  if (status === "Diperiksa internal" || status === "Selesai") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (status === "Ditinjau" || status === "Persiapan") {
    return "border-amber-200 bg-amber-50 text-amber-800";
  }
  if (status === "Perlu klarifikasi") {
    return "border-rose-200 bg-rose-50 text-rose-700";
  }
  return "border-slate-200 bg-slate-100 text-slate-600";
}

function StatusPill({ status }: { status: string }) {
  return (
    <span className={"inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold " + statusClass(status)}>
      {status}
    </span>
  );
}

function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={labelClass + " " + className}>
      {label}
      {children}
    </label>
  );
}

export function ElectionWorkspace() {
  const [witnesses, setWitnesses] = useState<DemoWitness[]>(demoWitnesses);
  const [workspace, setWorkspace] = useState<WorkspaceState>(() => makeSeedState(demoWitnesses));
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [periodMessage, setPeriodMessage] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [tpsFormOpen, setTpsFormOpen] = useState(false);
  const [editingTpsId, setEditingTpsId] = useState<string | null>(null);
  const [tpsCode, setTpsCode] = useState("");
  const [tpsCity, setTpsCity] = useState("Jakarta Pusat");
  const [tpsDistrict, setTpsDistrict] = useState("");
  const [tpsVillage, setTpsVillage] = useState("");
  const [tpsAddress, setTpsAddress] = useState("");
  const [tpsSearch, setTpsSearch] = useState("");
  const [assignmentTpsId, setAssignmentTpsId] = useState("");
  const [assignmentWitnessId, setAssignmentWitnessId] = useState("");
  const [assignmentRole, setAssignmentRole] = useState<"Saksi utama" | "Saksi pendamping">("Saksi utama");

  const [resultTpsId, setResultTpsId] = useState("");
  const [resultSourceType, setResultSourceType] = useState<SourceType>("Laporan saksi");
  const [resultDpt, setResultDpt] = useState("");
  const [resultHadir, setResultHadir] = useState("");
  const [resultValid, setResultValid] = useState("");
  const [resultInvalid, setResultInvalid] = useState("");
  const [resultSourceRef, setResultSourceRef] = useState("");
  const [resultNotes, setResultNotes] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const currentWitnesses = readWitnesses();
      setWitnesses(currentWitnesses);
      try {
        const raw = window.localStorage.getItem(STORE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
          if (
            parsed.period &&
            Array.isArray(parsed.tps) &&
            Array.isArray(parsed.assignments) &&
            Array.isArray(parsed.results) &&
            Array.isArray(parsed.audit)
          ) {
            setWorkspace({
              ...(parsed as WorkspaceState),
              dptProgress: Array.isArray(parsed.dptProgress) ? parsed.dptProgress as TpsDptProgress[] : [],
              networkMembers: Array.isArray(parsed.networkMembers) ? parsed.networkMembers as TpsNetworkMember[] : [],
              decrees: Array.isArray(parsed.decrees) ? parsed.decrees as TpsDecreeMetadata[] : [],
            });
          } else {
            setWorkspace(makeSeedState(currentWitnesses));
          }
        } else {
          setWorkspace(makeSeedState(currentWitnesses));
        }
      } catch (restoreError) {
        console.warn("Workspace pengamanan suara tidak dapat dipulihkan.", restoreError);
        setWorkspace(makeSeedState(currentWitnesses));
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(workspace));
    } catch (storageError) {
      console.warn("Workspace pengamanan suara tidak dapat disimpan.", storageError);
    }
  }, [hydrated, workspace]);

  const assignmentsByTps = useMemo(() => {
    const map = new Map<string, WitnessAssignment[]>();
    workspace.assignments.forEach((assignment) => {
      const current = map.get(assignment.tpsId) ?? [];
      current.push(assignment);
      map.set(assignment.tpsId, current);
    });
    return map;
  }, [workspace.assignments]);

  const witnessById = useMemo(
    () => new Map(witnesses.map((witness) => [witness.id, witness])),
    [witnesses],
  );

  const assignedWitnessIds = useMemo(
    () => new Set(workspace.assignments.map((assignment) => assignment.witnessId)),
    [workspace.assignments],
  );

  const assignableWitnesses = useMemo(
    () =>
      witnesses.filter(
        (witness) =>
          eligibleStatuses.includes(witness.status) &&
          (!assignedWitnessIds.has(witness.id) ||
            workspace.assignments.some(
              (assignment) => assignment.witnessId === witness.id && assignment.tpsId === assignmentTpsId,
            )),
      ),
    [witnesses, assignedWitnessIds, workspace.assignments, assignmentTpsId],
  );

  const filteredTps = useMemo(() => {
    const query = tpsSearch.trim().toLocaleLowerCase("id-ID");
    return workspace.tps.filter((tps) =>
      !query ||
      [tps.id, tps.city, tps.district, tps.village, tps.address]
        .join(" ")
        .toLocaleLowerCase("id-ID")
        .includes(query),
    );
  }, [workspace.tps, tpsSearch]);

  const tpsWithAssignments = new Set(workspace.assignments.map((assignment) => assignment.tpsId));
  const reviewedCount = workspace.results.filter((result) => result.status === "Diperiksa internal").length;
  const pendingReviewCount = workspace.results.filter(
    (result) => result.status === "Dikirim" || result.status === "Ditinjau" || result.status === "Perlu klarifikasi",
  ).length;
  const selectedAssignmentCount = (assignmentsByTps.get(assignmentTpsId) ?? []).length;

  function updateWorkspace(patch: Partial<WorkspaceState>, audit?: AuditEntry) {
    setWorkspace((current) => ({
      ...current,
      ...patch,
      audit: audit ? [audit, ...current.audit].slice(0, 80) : current.audit,
    }));
  }

  function savePeriod(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("periodName") ?? "").trim();
    const type = String(data.get("periodType") ?? "Simulasi internal");
    const status = String(data.get("periodStatus") ?? "Draft") as PeriodStatus;
    const startDate = String(data.get("startDate") ?? "");
    const endDate = String(data.get("endDate") ?? "");
    if (!name) {
      setPeriodMessage("Nama periode wajib diisi.");
      return;
    }
    if (startDate && endDate && endDate < startDate) {
      setPeriodMessage("Tanggal akhir tidak boleh lebih awal dari tanggal mulai.");
      return;
    }
    const period = { ...workspace.period, name, type, status, startDate, endDate };
    updateWorkspace(
      { period },
      makeAudit("Periode diperbarui", name + " · " + status),
    );
    setPeriodMessage("Konfigurasi periode simulasi berhasil disimpan.");
    setNotice("");
    setError("");
  }

  function openTpsForm(item?: TpsRecord) {
    setEditingTpsId(item?.id ?? null);
    setTpsCode(item?.id ?? "");
    setTpsCity(item?.city ?? "Jakarta Pusat");
    setTpsDistrict(item?.district ?? "");
    setTpsVillage(item?.village ?? "");
    setTpsAddress(item?.address ?? "");
    setTpsFormOpen(true);
    setError("");
    setNotice("");
  }

  function saveTps(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = tpsCode.trim().toUpperCase();
    const district = tpsDistrict.trim();
    const village = tpsVillage.trim();
    if (!id || !district || !village) {
      setError("Kode TPS, kecamatan, dan kelurahan wajib dilengkapi.");
      return;
    }
    const duplicate = workspace.tps.some(
      (item) => item.id.toLocaleLowerCase("id-ID") === id.toLocaleLowerCase("id-ID") && item.id !== editingTpsId,
    );
    if (duplicate) {
      setError("Kode TPS sudah tercatat pada master periode ini.");
      return;
    }
    const item: TpsRecord = {
      id,
      city: tpsCity,
      district,
      village,
      address: tpsAddress.trim(),
      createdAt: editingTpsId
        ? workspace.tps.find((record) => record.id === editingTpsId)?.createdAt ?? new Date().toISOString()
        : new Date().toISOString(),
    };
    const next = editingTpsId
      ? workspace.tps.map((record) => (record.id === editingTpsId ? item : record))
      : [item, ...workspace.tps];
    updateWorkspace(
      { tps: next },
      makeAudit(editingTpsId ? "Master TPS diperbarui" : "Master TPS ditambahkan", id + " · " + district + " / " + village),
    );
    setAssignmentTpsId(id);
    setResultTpsId(id);
    setTpsFormOpen(false);
    setNotice(editingTpsId ? "Master TPS berhasil diperbarui." : "TPS berhasil ditambahkan ke master simulasi.");
    setError("");
  }

  function saveAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const targetTps = workspace.tps.find((item) => item.id === assignmentTpsId);
    const witness = witnessById.get(assignmentWitnessId);
    if (!targetTps || !witness) {
      setError("Pilih TPS dan saksi yang tersedia.");
      return;
    }
    const existingAtTps = assignmentsByTps.get(targetTps.id) ?? [];
    if (existingAtTps.length >= 2) {
      setError("Satu TPS maksimal memiliki dua penugasan saksi pada simulasi ini.");
      return;
    }
    if (workspace.assignments.some((assignment) => assignment.witnessId === witness.id)) {
      setError("Saksi sudah ditugaskan pada TPS lain dalam periode ini.");
      return;
    }
    if (!eligibleStatuses.includes(witness.status)) {
      setError("Saksi harus berstatus terverifikasi sebelum dapat ditugaskan.");
      return;
    }
    const assignment: WitnessAssignment = {
      id: makeId("ASN"),
      tpsId: targetTps.id,
      witnessId: witness.id,
      role: assignmentRole,
      assignedAt: new Date().toISOString(),
    };
    updateWorkspace(
      { assignments: [...workspace.assignments, assignment] },
      makeAudit("Saksi ditugaskan", witness.name + " → " + targetTps.id + " · " + assignmentRole),
    );
    setAssignmentWitnessId("");
    setNotice("Penugasan simulasi berhasil dicatat.");
    setError("");
  }

  function removeAssignment(assignmentId: string) {
    const assignment = workspace.assignments.find((item) => item.id === assignmentId);
    if (!assignment) return;
    const witness = witnessById.get(assignment.witnessId);
    updateWorkspace(
      { assignments: workspace.assignments.filter((item) => item.id !== assignmentId) },
      makeAudit("Penugasan dibatalkan", (witness?.name ?? assignment.witnessId) + " · " + assignment.tpsId),
    );
    setNotice("Penugasan simulasi dibatalkan dan riwayat dicatat.");
  }

  function saveDptProgress(record: TpsDptProgress) {
    const exists = workspace.dptProgress.some((item) => item.tpsId === record.tpsId);
    updateWorkspace(
      { dptProgress: [...workspace.dptProgress.filter((item) => item.tpsId !== record.tpsId), record] },
      makeAudit(exists ? "Rekap DPT dan visitasi diperbarui" : "Rekap DPT dan visitasi dicatat", record.tpsId + " · ceklis " + record.checkedCount + "/" + Math.floor(record.dptTotal * 0.5) + " batas 50% · visitasi " + record.visitedCount + "/" + record.visitTargetCount),
    );
    setNotice("Rekap agregat DPT dan visitasi berhasil disimpan pada simulasi lokal.");
    setError("");
  }

  function addNetworkMember(tpsId: string, witnessId: string) {
    const witness = witnessById.get(witnessId);
    if (!workspace.tps.some((item) => item.id === tpsId) || !witness || !eligibleStatuses.includes(witness.status)) {
      setError("TPS dan profil terverifikasi harus dipilih sebelum menambah jaringan.");
      return;
    }
    if (workspace.networkMembers.some((item) => item.witnessId === witnessId)) {
      setError("Profil tersebut sudah tercatat dalam jaringan BSNPG TPS.");
      return;
    }
    const currentMembers = workspace.networkMembers.filter((item) => item.tpsId === tpsId);
    const managerCount = currentMembers.filter((item) => item.role === "Pengurus BSNPG TPS").length;
    const member: TpsNetworkMember = {
      id: makeId("JARINGAN"),
      tpsId,
      witnessId,
      role: managerCount < 10 ? "Pengurus BSNPG TPS" : "Anggota BSNPG TPS",
      createdAt: new Date().toISOString(),
    };
    updateWorkspace(
      {
        networkMembers: [...workspace.networkMembers, member],
        decrees: workspace.decrees.filter((item) => item.tpsId !== tpsId),
      },
      makeAudit("Personel jaringan BSNPG TPS ditambahkan", witness.name + " · " + tpsId + " · " + member.role + ". Metadata SK sebelumnya perlu dicatat ulang bila ada."),
    );
    setNotice("Personel ditambahkan ke jaringan TPS. Metadata SK lama untuk TPS ini dibatalkan dari register simulasi.");
    setError("");
  }

  function removeNetworkMember(memberId: string) {
    const member = workspace.networkMembers.find((item) => item.id === memberId);
    if (!member) return;
    const witness = witnessById.get(member.witnessId);
    updateWorkspace(
      {
        networkMembers: workspace.networkMembers.filter((item) => item.id !== memberId),
        decrees: workspace.decrees.filter((item) => item.tpsId !== member.tpsId),
      },
      makeAudit("Personel jaringan BSNPG TPS dilepas", (witness?.name ?? member.witnessId) + " · " + member.tpsId + ". Metadata SK perlu dicatat ulang bila ada."),
    );
    setNotice("Personel dilepas dari jaringan simulasi; metadata SK TPS terkait harus dicatat ulang.");
    setError("");
  }

  function saveDecreeMetadata(record: TpsDecreeMetadata) {
    if (!workspace.networkMembers.some((item) => item.tpsId === record.tpsId)) {
      setError("Susunan jaringan TPS belum tersedia.");
      return;
    }
    const exists = workspace.decrees.some((item) => item.tpsId === record.tpsId);
    updateWorkspace(
      { decrees: [...workspace.decrees.filter((item) => item.tpsId !== record.tpsId), record] },
      makeAudit(exists ? "Metadata SK BSNPG TPS diperbarui" : "Metadata SK BSNPG TPS dicatat", record.tpsId + " · " + record.number + " · penerbit " + record.issuer + ". Referensi dokumen saja, tidak ada penerbitan dari aplikasi."),
    );
    setNotice("Metadata SK tercatat pada simulasi; aplikasi tidak menerbitkan atau mengunggah dokumen SK.");
    setError("");
  }

  function saveResult(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const dpt = Number(resultDpt);
    const hadir = Number(resultHadir);
    const valid = Number(resultValid);
    const invalid = Number(resultInvalid);
    if (!resultTpsId || !workspace.tps.some((item) => item.id === resultTpsId)) {
      setError("Pilih TPS yang terdaftar pada master periode.");
      return;
    }
    if (!resultSourceRef.trim()) {
      setError("Nomor formulir atau referensi sumber wajib diisi.");
      return;
    }
    if ([dpt, hadir, valid, invalid].some((number) => !Number.isSafeInteger(number) || number < 0)) {
      setError("Seluruh angka harus berupa bilangan bulat nol atau lebih.");
      return;
    }
    if (hadir > dpt || valid + invalid > hadir) {
      setError("Validasi angka gagal: pemilih hadir tidak boleh melebihi DPT dan suara sah + tidak sah tidak boleh melebihi pemilih hadir.");
      return;
    }
    const now = new Date().toISOString();
    const item: ResultRecord = {
      id: makeId("HASIL"),
      tpsId: resultTpsId,
      sourceType: resultSourceType,
      dpt,
      hadir,
      valid,
      invalid,
      sourceRef: resultSourceRef.trim(),
      notes: resultNotes.trim(),
      status: "Dikirim",
      createdAt: now,
      updatedAt: now,
    };
    updateWorkspace(
      { results: [item, ...workspace.results] },
      makeAudit("Data hasil diterima", item.tpsId + " · sumber: " + item.sourceType + " · referensi: " + item.sourceRef),
    );
    setResultDpt("");
    setResultHadir("");
    setResultValid("");
    setResultInvalid("");
    setResultSourceRef("");
    setResultNotes("");
    setNotice("Data simulasi berhasil dicatat dengan status Dikirim, menunggu pemeriksaan internal.");
    setError("");
  }

  function updateReview(item: ResultRecord, status: ReviewStatus) {
    const updatedAt = new Date().toISOString();
    updateWorkspace(
      {
        results: workspace.results.map((record) =>
          record.id === item.id ? { ...record, status, updatedAt } : record,
        ),
      },
      makeAudit(
        "Status pemeriksaan diperbarui",
        item.tpsId + " · " + item.status + " → " + status + " · " + item.sourceRef,
      ),
    );
    setNotice("Status pemeriksaan internal diperbarui.");
    setError("");
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: "Ringkasan" },
    { id: "tps", label: "Master TPS & Saksi" },
    { id: "dpt", label: "Ceklis DPT & Visitasi" },
    { id: "network", label: "Jaringan TPS & SK" },
    { id: "results", label: "Input Hasil" },
    { id: "review", label: "Pemeriksaan" },
    { id: "coverage", label: "Cakupan TPS" },
  ];

  const cityCounts = useMemo(
    () =>
      ["Jakarta Pusat", "Jakarta Utara", "Jakarta Barat", "Jakarta Selatan", "Jakarta Timur", "Kepulauan Seribu"].map(
        (city) => ({
          city,
          total: workspace.tps.filter((item) => item.city === city).length,
          assigned: workspace.tps.filter(
            (item) => item.city === city && (assignmentsByTps.get(item.id)?.length ?? 0) > 0,
          ).length,
        }),
      ),
    [workspace.tps, assignmentsByTps],
  );

  if (!hydrated) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
        Memuat workspace simulasi pengamanan suara…
      </div>
    );
  }

  return (
    <div className="space-y-5 text-slate-800">
      <header className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-amber-700">
            BSNPG DKI JAKARTA · OPERASIONAL PEMILU
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-[#15263D] sm:text-3xl">
              Pengamanan Suara
            </h1>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-bold tracking-wide text-amber-800">
              MODE SIMULASI
            </span>
          </div>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Kelola periode, cakupan TPS, penugasan saksi, pencatatan hasil berdasarkan sumber, dan pemeriksaan internal dalam satu workspace.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-right">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Periode aktif pada workspace</p>
          <p className="mt-1 max-w-xs text-sm font-bold text-slate-800">{workspace.period.name}</p>
          <p className="mt-1 text-xs text-slate-500">{workspace.period.type} · {workspace.period.region}</p>
        </div>
      </header>

      <section className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs leading-5 text-amber-950">
        <strong>Data simulasi lokal.</strong> Seluruh perubahan hanya tersimpan pada browser ini. Laporan saksi, dokumen rekap internal, dokumen resmi penyelenggara, dan hasil pemeriksaan internal dicatat sebagai sumber/status yang berbeda. Pemeriksaan internal tidak mengubah catatan menjadi hasil resmi atau penetapan penyelenggara.
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Konfigurasi periode</h2>
            <p className="mt-1 text-xs text-slate-500">Pilih konteks kerja secara eksplisit agar data tidak tercampur antarperiode.</p>
          </div>
          <StatusPill status={workspace.period.status} />
        </div>
        <form key={workspace.period.name + workspace.period.type + workspace.period.status + workspace.period.startDate + workspace.period.endDate} onSubmit={savePeriod} className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <Field label="Nama periode">
            <input className={inputClass} name="periodName" aria-label="Nama periode" defaultValue={workspace.period.name} required />
          </Field>
          <Field label="Jenis pemilihan / konteks">
            <select className={inputClass} name="periodType" aria-label="Jenis periode" defaultValue={workspace.period.type}>
              <option>Simulasi internal</option>
              <option>Pemilihan umum</option>
              <option>Pemilihan kepala daerah</option>
              <option>Pemilihan legislatif</option>
              <option>Pemilihan presiden</option>
            </select>
          </Field>
          <Field label="Status periode">
            <select className={inputClass} name="periodStatus" aria-label="Status periode" defaultValue={workspace.period.status}>
              <option>Draft</option>
              <option>Persiapan</option>
              <option>Berlangsung</option>
              <option>Selesai</option>
            </select>
          </Field>
          <Field label="Tanggal mulai">
            <input className={inputClass} name="startDate" type="date" aria-label="Tanggal mulai" defaultValue={workspace.period.startDate} />
          </Field>
          <Field label="Tanggal akhir">
            <input className={inputClass} name="endDate" type="date" aria-label="Tanggal akhir" defaultValue={workspace.period.endDate} />
          </Field>
          <div className="flex items-end gap-3 sm:col-span-2 xl:col-span-5">
            <button className={buttonPrimary} type="submit">Simpan periode</button>
            {periodMessage && <span role="status" className="text-xs text-slate-600">{periodMessage}</span>}
          </div>
        </form>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="TPS pada master" value={workspace.tps.length} detail="Cakupan data simulasi" />
        <Metric label="TPS dengan saksi" value={tpsWithAssignments.size} detail="Minimal satu penugasan" />
        <Metric label="Catatan hasil" value={workspace.results.length} detail="Dari seluruh jenis sumber" />
        <Metric label="Menunggu pemeriksaan" value={pendingReviewCount} detail="Dikirim, ditinjau, atau klarifikasi" />
      </div>

      {(error || notice) && (
        <div role={error ? "alert" : "status"} className={"rounded-xl border px-4 py-3 text-xs leading-5 " + (error ? "border-rose-200 bg-rose-50 text-rose-800" : "border-emerald-200 bg-emerald-50 text-emerald-800")}>
          {error || notice}
        </div>
      )}

      <nav className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1" aria-label="Navigasi workspace pengamanan suara">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={activeTab === tab.id}
            onClick={() => { setActiveTab(tab.id); setError(""); setNotice(""); }}
            className={"shrink-0 rounded-lg px-3 py-2.5 text-xs font-semibold transition " + (activeTab === tab.id ? "bg-[#172B46] text-white shadow-sm" : "text-slate-600 hover:bg-slate-100")}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {activeTab === "overview" && (
        <div className="grid gap-4 xl:grid-cols-[1.35fr_.8fr]">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Kondisi operasional periode</h2>
                <p className="mt-1 text-xs text-slate-500">Ringkasan master TPS, penugasan, dan pencatatan.</p>
              </div>
              <button type="button" className={buttonSecondary} onClick={() => setActiveTab("tps")}>Kelola TPS</button>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <OverviewValue label="TPS belum memiliki saksi" value={workspace.tps.filter((item) => (assignmentsByTps.get(item.id)?.length ?? 0) === 0).length} />
              <OverviewValue label="Saksi terdaftar pada periode" value={workspace.assignments.length} />
              <OverviewValue label="Pemeriksaan internal selesai" value={reviewedCount} />
              <OverviewValue label="Referensi sumber resmi" value={workspace.results.filter((item) => item.sourceType === "Dokumen resmi penyelenggara").length} />
            </div>
            <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold text-slate-700">Pemisahan sumber data</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <SourceCount label="Laporan saksi" count={workspace.results.filter((item) => item.sourceType === "Laporan saksi").length} />
                <SourceCount label="Dokumen rekap internal" count={workspace.results.filter((item) => item.sourceType === "Dokumen rekap internal").length} />
                <SourceCount label="Dokumen resmi penyelenggara" count={workspace.results.filter((item) => item.sourceType === "Dokumen resmi penyelenggara").length} />
              </div>
            </div>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <h2 className="text-sm font-bold text-slate-900">Riwayat aktivitas</h2>
            <p className="mt-1 text-xs text-slate-500">Perubahan lokal pada workspace ini.</p>
            <div className="mt-4 space-y-3">
              {workspace.audit.slice(0, 7).map((entry) => (
                <div key={entry.id} className="border-l-2 border-amber-300 pl-3">
                  <p className="text-xs font-semibold text-slate-800">{entry.action}</p>
                  <p className="mt-0.5 text-[11px] leading-5 text-slate-500">{entry.detail}</p>
                  <p className="mt-1 text-[10px] text-slate-400">{formatDateTime(entry.createdAt)}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {activeTab === "tps" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Master TPS dan penugasan saksi</h2>
              <p className="mt-1 text-xs text-slate-500">Kode TPS harus unik dalam periode. Penugasan hanya untuk profil saksi yang sudah terverifikasi.</p>
            </div>
            <button type="button" className={buttonPrimary} onClick={() => openTpsForm()}>Tambah TPS</button>
          </div>

          {tpsFormOpen && (
            <form onSubmit={saveTps} className="mt-4 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-slate-900">{editingTpsId ? "Ubah master TPS" : "Tambah master TPS"}</h3>
                <button type="button" className={buttonSecondary} onClick={() => setTpsFormOpen(false)}>Batal</button>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                <Field label="Kode TPS">
                  <input className={inputClass} aria-label="Kode TPS" value={tpsCode} disabled={Boolean(editingTpsId)} onChange={(event) => setTpsCode(event.target.value)} required />
                </Field>
                <Field label="Kota administrasi">
                  <select className={inputClass} aria-label="Kota administrasi" value={tpsCity} onChange={(event) => setTpsCity(event.target.value)}>
                    <option>Jakarta Pusat</option>
                    <option>Jakarta Utara</option>
                    <option>Jakarta Barat</option>
                    <option>Jakarta Selatan</option>
                    <option>Jakarta Timur</option>
                    <option>Kepulauan Seribu</option>
                  </select>
                </Field>
                <Field label="Kecamatan">
                  <input className={inputClass} aria-label="Kecamatan" value={tpsDistrict} onChange={(event) => setTpsDistrict(event.target.value)} required />
                </Field>
                <Field label="Kelurahan">
                  <input className={inputClass} aria-label="Kelurahan" value={tpsVillage} onChange={(event) => setTpsVillage(event.target.value)} required />
                </Field>
                <Field label="Alamat / penanda lokasi">
                  <input className={inputClass} aria-label="Alamat atau penanda lokasi" value={tpsAddress} onChange={(event) => setTpsAddress(event.target.value)} placeholder="Opsional" />
                </Field>
              </div>
              <button type="submit" className={buttonPrimary + " mt-4"}>Simpan TPS</button>
            </form>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
            <input className={inputClass + " mt-0"} aria-label="Cari master TPS" placeholder="Cari kode TPS atau wilayah…" value={tpsSearch} onChange={(event) => setTpsSearch(event.target.value)} />
            <p className="self-center text-xs text-slate-500">{filteredTps.length} dari {workspace.tps.length} TPS</p>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-400">
                  <th className="px-3 py-3">Kode TPS</th><th className="px-3 py-3">Wilayah</th><th className="px-3 py-3">Saksi</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredTps.map((item) => {
                  const assigned = assignmentsByTps.get(item.id) ?? [];
                  return (
                    <tr key={item.id} className="border-b border-slate-100 last:border-0">
                      <td className="px-3 py-3 font-bold text-slate-800">{item.id}</td>
                      <td className="px-3 py-3 text-slate-600">{item.village}, {item.district}<span className="block text-[10px] text-slate-400">{item.city}</span></td>
                      <td className="px-3 py-3 text-slate-600">
                        {assigned.length ? (
                          <div className="space-y-1.5">
                            {assigned.map((assignment) => {
                              const witnessName = witnessById.get(assignment.witnessId)?.name ?? "Profil tidak tersedia";
                              return (
                                <div key={assignment.id} className="flex items-center gap-2">
                                  <span>{witnessName}</span>
                                  <button type="button" className="text-[10px] font-semibold text-rose-600 hover:underline" aria-label={"Batalkan penugasan " + witnessName} onClick={() => removeAssignment(assignment.id)}>Lepas</button>
                                </div>
                              );
                            })}
                          </div>
                        ) : "Belum ditugaskan"}
                      </td>
                      <td className="px-3 py-3"><StatusPill status={assigned.length ? "Saksi ditugaskan" : "Belum ditugaskan"} /></td>
                      <td className="px-3 py-3"><button type="button" className={buttonSecondary} onClick={() => openTpsForm(item)}>Ubah</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredTps.length === 0 && <p className="py-8 text-center text-xs text-slate-500">Belum ada TPS yang sesuai dengan pencarian.</p>}
          </div>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <h3 className="text-sm font-bold text-slate-900">Penugasan saksi untuk TPS</h3>
            <form onSubmit={saveAssignment} className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Field label="Pilih TPS">
                <select className={inputClass} aria-label="Pilih TPS penugasan" value={assignmentTpsId} onChange={(event) => setAssignmentTpsId(event.target.value)} required>
                  <option value="">Pilih TPS</option>
                  {workspace.tps.map((item) => <option key={item.id} value={item.id}>{item.id} · {item.village}</option>)}
                </select>
              </Field>
              <Field label="Pilih saksi terverifikasi">
                <select className={inputClass} aria-label="Pilih saksi terverifikasi" value={assignmentWitnessId} onChange={(event) => setAssignmentWitnessId(event.target.value)} required>
                  <option value="">Pilih saksi</option>
                  {assignableWitnesses.map((witness) => <option key={witness.id} value={witness.id}>{witness.name} · {witness.id}</option>)}
                </select>
              </Field>
              <Field label="Peran penugasan">
                <select className={inputClass} aria-label="Peran penugasan" value={assignmentRole} onChange={(event) => setAssignmentRole(event.target.value as "Saksi utama" | "Saksi pendamping")}>
                  <option>Saksi utama</option><option>Saksi pendamping</option>
                </select>
              </Field>
              <div className="flex items-end">
                <button type="submit" className={buttonPrimary} disabled={!assignmentTpsId || !assignmentWitnessId || selectedAssignmentCount >= 2}>Tetapkan saksi</button>
              </div>
            </form>
            <p className="mt-2 text-[11px] text-slate-500">Maksimal dua saksi per TPS. Satu profil hanya dapat ditugaskan satu kali pada periode yang sama. Kandidat dengan status belum terverifikasi tidak dapat dipilih.</p>
          </div>
        </section>
      )}

      {activeTab === "dpt" && (
        <BsnpgTpsWorkflow
          mode="dpt"
          tps={workspace.tps}
          witnesses={witnesses}
          dptProgress={workspace.dptProgress}
          networkMembers={workspace.networkMembers}
          decrees={workspace.decrees}
          onSaveDpt={saveDptProgress}
          onAddNetworkMember={addNetworkMember}
          onRemoveNetworkMember={removeNetworkMember}
          onSaveDecree={saveDecreeMetadata}
        />
      )}

      {activeTab === "network" && (
        <BsnpgTpsWorkflow
          mode="network"
          tps={workspace.tps}
          witnesses={witnesses}
          dptProgress={workspace.dptProgress}
          networkMembers={workspace.networkMembers}
          decrees={workspace.decrees}
          onSaveDpt={saveDptProgress}
          onAddNetworkMember={addNetworkMember}
          onRemoveNetworkMember={removeNetworkMember}
          onSaveDecree={saveDecreeMetadata}
        />
      )}

      {activeTab === "results" && (
        <section className="grid gap-4 xl:grid-cols-[.9fr_1.1fr]">
          <form onSubmit={saveResult} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <h2 className="text-sm font-bold text-slate-900">Catat ringkasan hasil TPS</h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">Catat angka sesuai sumber yang dirujuk. Form ini tidak menetapkan hasil pemenang atau hasil resmi.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="TPS">
                <select className={inputClass} aria-label="TPS hasil" value={resultTpsId} onChange={(event) => setResultTpsId(event.target.value)} required>
                  <option value="">Pilih TPS</option>
                  {workspace.tps.map((item) => <option key={item.id} value={item.id}>{item.id} · {item.village}</option>)}
                </select>
              </Field>
              <Field label="Jenis sumber">
                <select className={inputClass} aria-label="Jenis sumber hasil" value={resultSourceType} onChange={(event) => setResultSourceType(event.target.value as SourceType)}>
                  <option>Laporan saksi</option>
                  <option>Dokumen rekap internal</option>
                  <option>Dokumen resmi penyelenggara</option>
                </select>
              </Field>
              <Field label="DPT">
                <input className={inputClass} aria-label="Jumlah DPT" type="number" min="0" step="1" inputMode="numeric" value={resultDpt} onChange={(event) => setResultDpt(event.target.value)} required />
              </Field>
              <Field label="Pemilih hadir">
                <input className={inputClass} aria-label="Jumlah pemilih hadir" type="number" min="0" step="1" inputMode="numeric" value={resultHadir} onChange={(event) => setResultHadir(event.target.value)} required />
              </Field>
              <Field label="Suara sah">
                <input className={inputClass} aria-label="Jumlah suara sah" type="number" min="0" step="1" inputMode="numeric" value={resultValid} onChange={(event) => setResultValid(event.target.value)} required />
              </Field>
              <Field label="Suara tidak sah">
                <input className={inputClass} aria-label="Jumlah suara tidak sah" type="number" min="0" step="1" inputMode="numeric" value={resultInvalid} onChange={(event) => setResultInvalid(event.target.value)} required />
              </Field>
              <Field label="Nomor formulir / referensi sumber" className="sm:col-span-2">
                <input className={inputClass} aria-label="Referensi sumber hasil" value={resultSourceRef} onChange={(event) => setResultSourceRef(event.target.value)} placeholder="Contoh: Formulir C-Hasil / kode dokumen" required />
              </Field>
              <Field label="Catatan pemeriksa / konteks" className="sm:col-span-2">
                <textarea className={inputClass + " min-h-20"} aria-label="Catatan hasil" value={resultNotes} onChange={(event) => setResultNotes(event.target.value)} placeholder="Catatan faktual, tanpa kesimpulan yang belum diverifikasi." />
              </Field>
            </div>
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] leading-5 text-slate-600">
              Pemeriksaan aritmetika: pemilih hadir tidak boleh melebihi DPT; suara sah ditambah tidak sah tidak boleh melebihi jumlah hadir. Nilai di luar batas akan ditolak.
            </div>
            <button type="submit" className={buttonPrimary + " mt-4"} disabled={workspace.tps.length === 0}>Simpan catatan hasil</button>
          </form>

          <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <h2 className="text-sm font-bold text-slate-900">Catatan hasil terbaru</h2>
            <p className="mt-1 text-xs text-slate-500">Setiap record tetap membawa jenis sumber dan referensinya.</p>
            <div className="mt-4 space-y-3">
              {workspace.results.slice(0, 8).map((item) => (
                <ResultCard key={item.id} item={item} onReview={() => { setActiveTab("review"); }} tpsName={item.tpsId} />
              ))}
              {workspace.results.length === 0 && <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-xs text-slate-500">Belum ada catatan hasil pada periode ini.</p>}
            </div>
          </section>
        </section>
      )}

      {activeTab === "review" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Pemeriksaan internal</h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">Periksa kelengkapan referensi dan konsistensi angka. Status ini bukan sertifikasi atau penetapan hasil resmi.</p>
          </div>
          <div className="mt-4 space-y-3">
            {workspace.results.map((item) => (
              <article key={item.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{item.tpsId}</p>
                    <p className="mt-1 text-xs text-slate-500">{item.sourceType} · {item.sourceRef}</p>
                  </div>
                  <StatusPill status={item.status} />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <MiniValue label="DPT" value={item.dpt.toLocaleString("id-ID")} />
                  <MiniValue label="Hadir" value={item.hadir.toLocaleString("id-ID")} />
                  <MiniValue label="Suara sah" value={item.valid.toLocaleString("id-ID")} />
                  <MiniValue label="Tidak sah" value={item.invalid.toLocaleString("id-ID")} />
                </div>
                {item.notes && <p className="mt-3 text-xs leading-5 text-slate-600">{item.notes}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  {item.status === "Dikirim" && <button type="button" className={buttonSecondary} onClick={() => updateReview(item, "Ditinjau")}>Tandai ditinjau</button>}
                  {item.status !== "Perlu klarifikasi" && item.status !== "Diperiksa internal" && <button type="button" className={buttonSecondary} onClick={() => updateReview(item, "Perlu klarifikasi")}>Perlu klarifikasi</button>}
                  {item.status === "Ditinjau" && <button type="button" className={buttonPrimary} onClick={() => updateReview(item, "Diperiksa internal")}>Selesaikan pemeriksaan internal</button>}
                </div>
                <p className="mt-2 text-[10px] text-slate-400">Diperbarui {formatDateTime(item.updatedAt)}</p>
              </article>
            ))}
            {workspace.results.length === 0 && <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-xs text-slate-500">Belum ada data yang menunggu pemeriksaan.</p>}
          </div>
        </section>
      )}

      {activeTab === "coverage" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="text-sm font-bold text-slate-900">Cakupan TPS per wilayah</h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">Daftar ini bersumber dari master TPS. Peta geografis belum diaktifkan karena koordinat lokasi TPS belum tersedia atau diverifikasi pada dataset simulasi.</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-xs">
              <thead><tr className="border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-400"><th className="px-3 py-3">Wilayah</th><th className="px-3 py-3">TPS di master</th><th className="px-3 py-3">TPS dengan saksi</th><th className="px-3 py-3">Belum ada saksi</th></tr></thead>
              <tbody>
                {cityCounts.map((item) => <tr key={item.city} className="border-b border-slate-100 last:border-0"><td className="px-3 py-3 font-semibold text-slate-800">{item.city}</td><td className="px-3 py-3">{item.total}</td><td className="px-3 py-3">{item.assigned}</td><td className="px-3 py-3">{item.total - item.assigned}</td></tr>)}
              </tbody>
            </table>
          </div>
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
            Jangan menampilkan marker atau batas cakupan di peta sebelum koordinat dan sumber geospasial TPS dapat diverifikasi. Alamat teks saja tidak digunakan untuk menebak titik lokasi.
          </div>
        </section>
      )}

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-[10px] text-slate-400">
        <span>BSNPG ONE · Pengamanan Suara · Preview demo</span>
        <span>{workspace.audit.length} aktivitas tercatat lokal · tidak tersinkron antarperangkat</span>
      </footer>
    </div>
  );
}

function Metric({ label, value, detail }: { label: string; value: number; detail: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-semibold text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold tracking-tight text-[#172B46]">{value.toLocaleString("id-ID")}</p>
      <p className="mt-1 text-[11px] text-slate-400">{detail}</p>
    </div>
  );
}

function OverviewValue({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-bold text-slate-900">{value.toLocaleString("id-ID")}</p>
    </div>
  );
}

function SourceCount({ label, count }: { label: string; count: number }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
      <p className="text-[10px] leading-4 text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-bold text-slate-800">{count.toLocaleString("id-ID")}</p>
    </div>
  );
}

function MiniValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 p-2.5">
      <p className="text-[10px] text-slate-400">{label}</p>
      <p className="mt-1 text-sm font-bold tabular-nums text-slate-800">{value}</p>
    </div>
  );
}

function ResultCard({
  item,
  onReview,
  tpsName,
}: {
  item: ResultRecord;
  onReview: () => void;
  tpsName: string;
}) {
  return (
    <article className="rounded-xl border border-slate-200 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-slate-900">{tpsName}</p>
        <StatusPill status={item.status} />
      </div>
      <p className="mt-1 text-[11px] text-slate-500">{item.sourceType} · {item.sourceRef}</p>
      <p className="mt-2 text-xs text-slate-700">DPT {item.dpt.toLocaleString("id-ID")} · Hadir {item.hadir.toLocaleString("id-ID")} · Sah {item.valid.toLocaleString("id-ID")} · Tidak sah {item.invalid.toLocaleString("id-ID")}</p>
      <button type="button" className={buttonSecondary + " mt-3"} onClick={onReview}>Buka pemeriksaan</button>
    </article>
  );
}
