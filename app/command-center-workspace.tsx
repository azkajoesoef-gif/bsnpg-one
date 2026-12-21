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
import { organizationBureaus } from "@/lib/organization-structure";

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
type OperationalAuditEvent = {
  id: string; module: string; recordTitle: string; action: string; detail: string;
  occurredAt: string; actor: string; source: string;
};
type TpsReadinessStatus = "Belum dimulai" | "Pembentukan" | "Struktur dasar lengkap" | "Administrasi tercatat" | "Perlu pemeriksaan";
type TpsFollowupPriority = "Rendah" | "Sedang" | "Tinggi" | "Mendesak";
type TpsFollowupStatus = "Ditugaskan" | "Dikerjakan" | "Menunggu verifikasi" | "Selesai" | "Dibatalkan";
type TpsFollowupHistoryEntry = { changedAt: string; actor: string; action: string; note: string };
type TpsFollowupTask = {
  id: string;
  tpsId: string;
  city: string;
  district: string;
  village: string;
  readinessStatus: TpsReadinessStatus;
  title: string;
  instructions: string;
  assignee: string;
  dueDate: string;
  priority: TpsFollowupPriority;
  status: TpsFollowupStatus;
  createdAt: string;
  updatedAt: string;
  completionNote: string;
  completionEvidence: string;
  history: TpsFollowupHistoryEntry[];
};
type TpsReadinessRow = {
  id: string; city: string; district: string; village: string;
  rosterCount: number; managementCount: number; memberCount: number;
  decreeNumber: string; decreeRecordedAt: string; status: TpsReadinessStatus;
};
type QualityFindingSeverity = "Tinggi" | "Sedang" | "Rendah";
type QualityFindingStatus = "Belum diperiksa" | "Ditinjau" | "Perlu koreksi" | "Selesai" | "Dikecualikan";
type QualityFinding = {
  id: string; category: string; severity: QualityFindingSeverity; title: string;
  entityLabel: string; location: string; description: string; suggestion: string;
};
type QualityFindingReviewHistory = { changedAt: string; actor: string; action: string; note: string };
type QualityFindingReview = {
  findingId: string; status: QualityFindingStatus; note: string;
  updatedAt: string; actor: string; history: QualityFindingReviewHistory[];
};
type QualityFindingDraft = { status: QualityFindingStatus; note: string };
type DemoElectionWorkspaceSummary = {
  period: { name: string; type?: string; status: string };
  tps: Array<{ id: string; city: string; district: string; village: string }>;
  assignments: Array<{ tpsId: string }>;
  results: Array<{ status: string; sourceType?: string }>;
  dptProgress?: Array<{ tpsId: string; dptTotal: number; checkedCount: number; visitTargetCount: number; visitedCount: number; verifiedCount: number }>;
  networkMembers?: Array<{ tpsId: string; witnessId: string; role: string }>;
  decrees?: Array<{ tpsId: string; number: string; issueDate: string; recordedAt?: string }>;
  audit: Array<{ id: string; action: string; detail: string; createdAt: string }>;
};

function getTpsFollowupPlan(row: TpsReadinessRow) {
  switch (row.status) {
    case "Belum dimulai":
      return {
        title: "Bentuk jaringan BSNPG TPS",
        instructions: "Koordinasikan pembentukan jaringan di TPS ini. Identifikasi calon personel dan pastikan data serta penempatannya tercatat pada modul terkait.",
      };
    case "Pembentukan":
      return {
        title: "Lengkapi 10 pengurus BSNPG TPS",
        instructions: "Tindak lanjuti kekurangan jumlah pengurus hingga mencapai struktur dasar 10 orang. Periksa kelengkapan profil dan penempatan personel.",
      };
    case "Struktur dasar lengkap":
      return {
        title: "Lengkapi administrasi metadata SK",
        instructions: "Periksa dokumen penetapan organisasi yang berlaku, lalu catat nomor dan referensi metadata SK pada register. Sistem ini tidak menerbitkan SK.",
      };
    case "Perlu pemeriksaan":
      return {
        title: "Periksa ketidaksesuaian jaringan dan administrasi",
        instructions: "Cocokkan kembali jumlah pengurus dan referensi administrasi. Perbaiki data sumber terlebih dahulu sebelum mengubah status kesiapan.",
      };
    case "Administrasi tercatat":
      return null;
  }
}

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
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [selectedVillage, setSelectedVillage] = useState("");
  const [selectedReadinessStatus, setSelectedReadinessStatus] = useState("");
  const [tpsSearch, setTpsSearch] = useState("");
  const [followupTasks, setFollowupTasks, followupTasksReady] = useDemoCollection<TpsFollowupTask>(
    "bsnpg-one-tps-followups-v1-" + demoSeedVersion,
    [],
  );
  const [qualityReviews, setQualityReviews, qualityReviewsReady] = useDemoCollection<QualityFindingReview>(
    "bsnpg-one-quality-reviews-v1-" + demoSeedVersion,
    [],
  );
  const [qualitySearch, setQualitySearch] = useState("");
  const [qualitySeverityFilter, setQualitySeverityFilter] = useState("");
  const [qualityStatusFilter, setQualityStatusFilter] = useState("");
  const [qualityDrafts, setQualityDrafts] = useState<Record<string, QualityFindingDraft>>({});
  const [qualityNotice, setQualityNotice] = useState("");
  const [auditSearch, setAuditSearch] = useState("");
  const [auditModuleFilter, setAuditModuleFilter] = useState("");
  const [auditPeriodFilter, setAuditPeriodFilter] = useState<"7" | "30" | "90" | "all">("all");
  const [auditNow, setAuditNow] = useState<number | null>(null);
  const [selectedTpsForFollowup, setSelectedTpsForFollowup] = useState<TpsReadinessRow | null>(null);
  const [followupAssignee, setFollowupAssignee] = useState("");
  const [followupDueDate, setFollowupDueDate] = useState("");
  const [followupPriority, setFollowupPriority] = useState<TpsFollowupPriority>("Sedang");
  const [followupInstructions, setFollowupInstructions] = useState("");
  const [followupFormError, setFollowupFormError] = useState("");
  const [followupNotice, setFollowupNotice] = useState("");
  const [taskSearch, setTaskSearch] = useState("");
  const [taskStatusFilter, setTaskStatusFilter] = useState("");
  const [taskPriorityFilter, setTaskPriorityFilter] = useState("");
  const [completionTaskId, setCompletionTaskId] = useState<string | null>(null);
  const [completionNote, setCompletionNote] = useState("");
  const [completionEvidence, setCompletionEvidence] = useState("");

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

  const ready = peopleReady && activitiesReady && reportsReady && documentsReady && academyProgramsReady && academyEnrollmentsReady && academyHistoryReady && workflowHistoryReady && electionReady && witnessReady && followupTasksReady && qualityReviewsReady;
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
  const tpsReadinessRows = useMemo<TpsReadinessRow[]>(() => {
    if (!electionWorkspace) return [];
    const rosterByTps = new Map<string, { total: number; management: number; members: number }>();
    for (const member of electionWorkspace.networkMembers ?? []) {
      const current = rosterByTps.get(member.tpsId) ?? { total: 0, management: 0, members: 0 };
      current.total += 1;
      if (member.role === "Pengurus BSNPG TPS") current.management += 1;
      if (member.role === "Anggota BSNPG TPS") current.members += 1;
      rosterByTps.set(member.tpsId, current);
    }
    const decreeByTps = new Map((electionWorkspace.decrees ?? []).map((decree) => [decree.tpsId, decree]));
    return electionWorkspace.tps.map((tps) => {
      const roster = rosterByTps.get(tps.id) ?? { total: 0, management: 0, members: 0 };
      const decree = decreeByTps.get(tps.id);
      let status: TpsReadinessStatus;
      if ((decree && roster.management < 10) || (roster.total > 0 && roster.management === 0)) status = "Perlu pemeriksaan";
      else if (roster.management >= 10 && decree) status = "Administrasi tercatat";
      else if (roster.management >= 10) status = "Struktur dasar lengkap";
      else if (roster.management > 0) status = "Pembentukan";
      else status = "Belum dimulai";
      return {
        id: tps.id,
        city: tps.city,
        district: tps.district,
        village: tps.village,
        rosterCount: roster.total,
        managementCount: roster.management,
        memberCount: roster.members,
        decreeNumber: decree?.number ?? "",
        decreeRecordedAt: decree?.recordedAt ?? "",
        status,
      };
    }).sort((a, b) => a.city.localeCompare(b.city, "id") || a.district.localeCompare(b.district, "id") || a.village.localeCompare(b.village, "id") || a.id.localeCompare(b.id, "id"));
  }, [electionWorkspace]);
  const tpsWithNetwork = tpsReadinessRows.filter((row) => row.rosterCount > 0).length;
  const tpsStructureComplete = tpsReadinessRows.filter((row) => row.managementCount >= 10).length;
  const tpsWithRecordedMetadata = tpsReadinessRows.filter((row) => Boolean(row.decreeNumber)).length;
  const tpsNeedFollowup = tpsReadinessRows.filter((row) => row.status !== "Administrasi tercatat").length;
  const activeFollowupTasks = followupTasks.filter((task) => task.status !== "Selesai" && task.status !== "Dibatalkan");
  const overdueFollowupTasks = activeFollowupTasks.filter((task) => task.dueDate < new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }));
  const verificationFollowupTasks = followupTasks.filter((task) => task.status === "Menunggu verifikasi");
  const completedFollowupTasks = followupTasks.filter((task) => task.status === "Selesai");
  const activeFollowupByTps = new Map(activeFollowupTasks.map((task) => [task.tpsId, task]));
  const qualityFindings = useMemo<QualityFinding[]>(() => {
    const findings: QualityFinding[] = [];
    const add = (finding: QualityFinding) => findings.push(finding);
    const byEmail = new Map<string, DemoPerson[]>();
    const byPhone = new Map<string, DemoPerson[]>();

    for (const person of people) {
      const email = (person.email || "").trim().toLocaleLowerCase("id-ID");
      if (email && email.includes("@")) {
        byEmail.set(email, [...(byEmail.get(email) ?? []), person]);
      }
      const rawPhone = (person.phone || "").trim();
      if (rawPhone && !/[•*xX]/.test(rawPhone)) {
        const phone = rawPhone.replace(/\D/g, "");
        if (phone.length >= 8) byPhone.set(phone, [...(byPhone.get(phone) ?? []), person]);
      }
    }

    for (const [email, group] of byEmail) {
      if (group.length < 2) continue;
      const ids = group.map((person) => person.id).sort();
      add({
        id: "qc-duplicate-email-" + ids.join("-"),
        category: "Duplikasi kontak",
        severity: "Sedang",
        title: "Alamat email digunakan lebih dari satu personel",
        entityLabel: group.map((person) => person.name + " (" + person.id + ")").join(" · "),
        location: Array.from(new Set(group.map((person) => person.region).filter(Boolean))).join(", ") || "Wilayah belum tercatat",
        description: "Alamat email yang sama tercatat pada " + group.length + " personel. Ini kandidat duplikasi kontak, bukan bukti bahwa personel tersebut adalah orang yang sama.",
        suggestion: "Konfirmasi kepada pemilik data, periksa sumber kontak, lalu koreksi hanya record yang terbukti keliru. Nilai kontak tidak ditampilkan pada register QC.",
      });
      void email;
    }

    for (const [phone, group] of byPhone) {
      if (group.length < 2) continue;
      const ids = group.map((person) => person.id).sort();
      add({
        id: "qc-duplicate-phone-" + ids.join("-"),
        category: "Duplikasi kontak",
        severity: "Sedang",
        title: "Nomor telepon digunakan lebih dari satu personel",
        entityLabel: group.map((person) => person.name + " (" + person.id + ")").join(" · "),
        location: Array.from(new Set(group.map((person) => person.region).filter(Boolean))).join(", ") || "Wilayah belum tercatat",
        description: "Nomor telepon yang sama tercatat pada " + group.length + " personel. Periksa apakah nomor tersebut kontak bersama atau salah input.",
        suggestion: "Validasi kepada koordinator/pemilik data sebelum memperbarui nomor. Kontak yang disamarkan tidak dibandingkan.",
      });
      void phone;
    }

    for (const person of people) {
      const bureau = organizationBureaus.find((item) => item.name === person.unit);
      if (!bureau || !bureau.sections.some((section) => section === person.section)) {
        add({
          id: "qc-org-placement-" + person.id,
          category: "Penempatan organisasi",
          severity: "Sedang",
          title: "Penempatan unit atau bagian perlu dicocokkan",
          entityLabel: person.name + " (" + person.id + ")",
          location: person.region || "Wilayah belum tercatat",
          description: "Unit/bagian pada profil tidak cocok dengan daftar unit dan bagian yang tersedia pada struktur organisasi aktif.",
          suggestion: "Cocokkan penempatan dengan struktur organisasi yang berlaku. QC tidak mengubah atau memindahkan personel secara otomatis.",
        });
      }

      const missing: string[] = [];
      if (!person.email?.trim()) missing.push("email");
      if (!person.phone?.trim()) missing.push("nomor telepon");
      if (!person.position?.trim()) missing.push("jabatan");
      if (!person.region?.trim()) missing.push("wilayah");
      if (missing.length) {
        add({
          id: "qc-profile-incomplete-" + person.id,
          category: "Kelengkapan profil",
          severity: missing.length >= 2 ? "Sedang" : "Rendah",
          title: "Profil personel belum lengkap",
          entityLabel: person.name + " (" + person.id + ")",
          location: person.region || "Wilayah belum tercatat",
          description: "Field yang belum terisi: " + missing.join(", ") + ".",
          suggestion: "Konfirmasi field yang kosong kepada pemilik data dan lengkapi setelah sumbernya jelas. Daftar ini merupakan indikator kelengkapan profil demo, bukan checklist legal/administratif resmi.",
        });
      }
    }

    const masterTps = new Set((electionWorkspace?.tps ?? []).map((item) => item.id));
    const knownWitnesses = new Set(witnesses.map((item) => item.id));
    const networkMembers = electionWorkspace?.networkMembers ?? [];
    const networkPairCounts = new Map<string, number>();
    const orphanTpsSeen = new Set<string>();
    const orphanWitnessSeen = new Set<string>();

    for (const member of networkMembers) {
      const pairKey = member.tpsId + "::" + member.witnessId;
      networkPairCounts.set(pairKey, (networkPairCounts.get(pairKey) ?? 0) + 1);

      if (!masterTps.has(member.tpsId) && !orphanTpsSeen.has(member.tpsId)) {
        orphanTpsSeen.add(member.tpsId);
        add({
          id: "qc-network-orphan-tps-" + member.tpsId,
          category: "Referensi jaringan TPS",
          severity: "Tinggi",
          title: "Jaringan merujuk TPS yang tidak ada di master",
          entityLabel: member.tpsId,
          location: "Lokasi TPS belum dapat dipetakan",
          description: "Terdapat personel jaringan yang mengacu pada kode TPS di luar daftar master TPS saat ini.",
          suggestion: "Periksa kode TPS dan periode data sumber. Hubungkan ke master yang benar atau koreksi referensi setelah diverifikasi.",
        });
      }

      if ((!member.witnessId || !knownWitnesses.has(member.witnessId)) && !orphanWitnessSeen.has(pairKey)) {
        orphanWitnessSeen.add(pairKey);
        add({
          id: "qc-network-orphan-witness-" + member.tpsId + "-" + (member.witnessId || "kosong"),
          category: "Referensi jaringan personel",
          severity: "Tinggi",
          title: "Referensi personel jaringan tidak ditemukan",
          entityLabel: member.witnessId || "ID personel kosong",
          location: member.tpsId,
          description: "Referensi personel pada jaringan TPS tidak cocok dengan direktori saksi/personel demo yang tersedia.",
          suggestion: "Periksa ID sumber dan hubungan record. Jangan membuat atau menghapus profil pengganti sebelum identitas sumber dikonfirmasi.",
        });
      }

      if (!["Pengurus BSNPG TPS", "Anggota BSNPG TPS"].includes(member.role)) {
        add({
          id: "qc-network-role-" + member.tpsId + "-" + member.witnessId,
          category: "Peran jaringan TPS",
          severity: "Sedang",
          title: "Peran jaringan tidak dikenali",
          entityLabel: (member.witnessId || "ID kosong") + " · " + member.tpsId,
          location: member.tpsId,
          description: "Nilai peran pada record jaringan tidak termasuk dua kategori peran yang dipakai pada workflow TPS demo.",
          suggestion: "Cocokkan nilai peran terhadap istilah yang berlaku pada modul jaringan sebelum melakukan koreksi.",
        });
      }
    }

    for (const [pairKey, count] of networkPairCounts) {
      if (count < 2) continue;
      const [tpsId, witnessId] = pairKey.split("::");
      add({
        id: "qc-duplicate-network-" + tpsId + "-" + witnessId,
        category: "Relasi jaringan TPS",
        severity: "Sedang",
        title: "Personel tercatat lebih dari sekali pada TPS yang sama",
        entityLabel: witnessId || "ID personel kosong",
        location: tpsId,
        description: "Relasi personel–TPS yang sama muncul " + count + " kali pada daftar jaringan. Pastikan apakah ini duplikasi record.",
        suggestion: "Bandingkan record sumber dan riwayat penempatan. Pertahankan satu relasi hanya setelah duplikasi terkonfirmasi.",
      });
    }

    const decrees = electionWorkspace?.decrees ?? [];
    const decreeGroups = new Map<string, typeof decrees>();
    for (const decree of decrees) {
      if (!masterTps.has(decree.tpsId)) {
        add({
          id: "qc-decree-orphan-tps-" + decree.tpsId,
          category: "Metadata SK",
          severity: "Tinggi",
          title: "Metadata SK merujuk TPS yang tidak ada di master",
          entityLabel: decree.tpsId,
          location: "Lokasi TPS belum dapat dipetakan",
          description: "Metadata administrasi SK tercatat untuk kode TPS yang tidak ditemukan pada master TPS aktif.",
          suggestion: "Periksa cakupan periode dan kode TPS pada sumber administrasi. Jangan menganggap metadata ini sebagai bukti SK terbit.",
        });
      }
      const number = (decree.number || "").trim().toLocaleLowerCase("id-ID");
      if (number) decreeGroups.set(number, [...(decreeGroups.get(number) ?? []), decree]);
    }
    for (const [number, group] of decreeGroups) {
      const distinctTps = Array.from(new Set(group.map((item) => item.tpsId)));
      if (distinctTps.length < 2) continue;
      add({
        id: "qc-duplicate-decree-" + distinctTps.sort().join("-"),
        category: "Metadata SK",
        severity: "Sedang",
        title: "Nomor referensi SK tercatat pada beberapa TPS",
        entityLabel: distinctTps.join(" · "),
        location: "Beberapa wilayah",
        description: "Nomor referensi metadata yang sama tercatat pada " + distinctTps.length + " TPS. Hal ini perlu dicocokkan dengan dokumen sumber, bukan langsung dianggap salah.",
        suggestion: "Periksa apakah dokumen memang mencakup beberapa TPS atau terjadi salah pencatatan. Referensi dokumen tidak diverifikasi otomatis.",
      });
      void number;
    }

    for (const row of tpsReadinessRows) {
      if (row.status !== "Perlu pemeriksaan") continue;
      const reason = row.decreeNumber && row.managementCount < 10
        ? "Metadata SK tercatat, tetapi jumlah pengurus kurang dari 10."
        : "Ada roster jaringan, tetapi belum ada personel berperan sebagai Pengurus BSNPG TPS.";
      add({
        id: "qc-tps-readiness-" + row.id,
        category: "Kesesuaian roster dan administrasi",
        severity: "Tinggi",
        title: "Jumlah pengurus dan metadata SK perlu diperiksa",
        entityLabel: row.id,
        location: [row.city, row.district, row.village].join(" · "),
        description: reason + " Status ini hanya indikator konsistensi data operasional.",
        suggestion: "Cocokkan roster, penetapan organisasi, dan referensi metadata. Sistem tidak menerbitkan SK serta tidak menetapkan kesiapan legal.",
      });
    }

    const severityOrder: Record<QualityFindingSeverity, number> = { Tinggi: 0, Sedang: 1, Rendah: 2 };
    return findings.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity] || a.category.localeCompare(b.category, "id") || a.entityLabel.localeCompare(b.entityLabel, "id"));
  }, [people, witnesses, electionWorkspace, tpsReadinessRows]);

  const qualityReviewById = useMemo(
    () => new Map(qualityReviews.map((item) => [item.findingId, item])),
    [qualityReviews],
  );
  const filteredQualityFindings = qualityFindings.filter((finding) => {
    const review = qualityReviewById.get(finding.id);
    const status = review?.status ?? "Belum diperiksa";
    const query = qualitySearch.trim().toLocaleLowerCase("id-ID");
    const searchable = [finding.id, finding.category, finding.title, finding.entityLabel, finding.location, finding.description].join(" ").toLocaleLowerCase("id-ID");
    return (!query || searchable.includes(query)) &&
      (!qualitySeverityFilter || finding.severity === qualitySeverityFilter) &&
      (!qualityStatusFilter || status === qualityStatusFilter);
  });
  const qcOpenCount = qualityFindings.filter((finding) => !["Selesai", "Dikecualikan"].includes(qualityReviewById.get(finding.id)?.status ?? "Belum diperiksa")).length;
  const qcHighCount = qualityFindings.filter((finding) => finding.severity === "Tinggi" && !["Selesai", "Dikecualikan"].includes(qualityReviewById.get(finding.id)?.status ?? "Belum diperiksa")).length;
  const qcUnreviewedCount = qualityFindings.filter((finding) => (qualityReviewById.get(finding.id)?.status ?? "Belum diperiksa") === "Belum diperiksa").length;
  const qcResolvedCount = qualityFindings.filter((finding) => ["Selesai", "Dikecualikan"].includes(qualityReviewById.get(finding.id)?.status ?? "Belum diperiksa")).length;

  const filteredFollowupTasks = followupTasks.filter((task) => {
    const query = taskSearch.trim().toLocaleLowerCase("id-ID");
    const searchable = [task.id, task.tpsId, task.city, task.district, task.village, task.title, task.assignee].join(" ").toLocaleLowerCase("id-ID");
    return (!query || searchable.includes(query)) &&
      (!taskStatusFilter || task.status === taskStatusFilter) &&
      (!taskPriorityFilter || task.priority === taskPriorityFilter);
  }).sort((a, b) => {
    const openA = a.status === "Selesai" || a.status === "Dibatalkan" ? 1 : 0;
    const openB = b.status === "Selesai" || b.status === "Dibatalkan" ? 1 : 0;
    return openA - openB || a.dueDate.localeCompare(b.dueDate) || b.updatedAt.localeCompare(a.updatedAt);
  });
  const districtOptions = Array.from(new Set(tpsReadinessRows.filter((row) => !selectedCity || row.city === selectedCity).map((row) => row.district))).sort((a, b) => a.localeCompare(b, "id"));
  const villageOptions = Array.from(new Set(tpsReadinessRows.filter((row) => (!selectedCity || row.city === selectedCity) && (!selectedDistrict || row.district === selectedDistrict)).map((row) => row.village))).sort((a, b) => a.localeCompare(b, "id"));
  const filteredTpsReadinessRows = tpsReadinessRows.filter((row) => {
    const query = tpsSearch.trim().toLocaleLowerCase("id-ID");
    const searchable = [row.id, row.city, row.district, row.village, row.decreeNumber].join(" ").toLocaleLowerCase("id-ID");
    return (!query || searchable.includes(query)) &&
      (!selectedCity || row.city === selectedCity) &&
      (!selectedDistrict || row.district === selectedDistrict) &&
      (!selectedVillage || row.village === selectedVillage) &&
      (!selectedReadinessStatus || row.status === selectedReadinessStatus);
  });
  function exportTpsReadinessCsv() {
    const rows = [
      ["TPS", "Kota/Kabupaten", "Kecamatan", "Kelurahan", "Jumlah Personel", "Pengurus BSNPG TPS", "Anggota BSNPG TPS", "Status Kesiapan Operasional", "Nomor Referensi SK", "Metadata SK Tercatat"],
      ...filteredTpsReadinessRows.map((row) => [row.id, row.city, row.district, row.village, String(row.rosterCount), String(row.managementCount), String(row.memberCount), row.status, row.decreeNumber, row.decreeNumber ? "Ya" : "Tidak"]),
    ];
    const csv = "\uFEFF" + rows.map((row) => row.map((value) => '"' + String(value).replace(/"/g, '""') + '"').join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "monitoring-kesiapan-tps-bsnpg-demo.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function updateQualityDraft(findingId: string, changes: Partial<QualityFindingDraft>) {
    const currentReview = qualityReviewById.get(findingId);
    setQualityDrafts((current) => ({
      ...current,
      [findingId]: {
        status: current[findingId]?.status ?? currentReview?.status ?? "Belum diperiksa",
        note: current[findingId]?.note ?? currentReview?.note ?? "",
        ...changes,
      },
    }));
  }

  function saveQualityReview(findingId: string) {
    const previous = qualityReviewById.get(findingId);
    const draft = qualityDrafts[findingId] ?? {
      status: previous?.status ?? "Belum diperiksa",
      note: previous?.note ?? "",
    };
    const note = draft.note.trim();
    if (["Selesai", "Dikecualikan"].includes(draft.status) && note.length < 8) {
      setQualityNotice("Catatan minimal 8 karakter wajib diisi untuk menyelesaikan atau mengecualikan temuan.");
      return;
    }
    const now = new Date().toISOString();
    const action = previous?.status && previous.status !== draft.status
      ? "Status diubah: " + previous.status + " → " + draft.status
      : "Hasil tinjauan diperbarui";
    const historyEntry: QualityFindingReviewHistory = {
      changedAt: now,
      actor: "Administrator demo",
      action,
      note: note || "Tidak ada catatan tambahan.",
    };
    const nextReview: QualityFindingReview = {
      findingId,
      status: draft.status,
      note,
      updatedAt: now,
      actor: "Administrator demo",
      history: [historyEntry, ...(previous?.history ?? [])],
    };
    setQualityReviews((items) => {
      const existingIndex = items.findIndex((item) => item.findingId === findingId);
      if (existingIndex < 0) return [...items, nextReview];
      return items.map((item, index) => index === existingIndex ? nextReview : item);
    });
    setQualityNotice("Hasil tinjauan " + findingId + " tersimpan pada data demo lokal.");
  }

  function exportQualityFindingsCsv() {
    const rows = [
      ["ID Temuan", "Kategori", "Tingkat", "Temuan", "Objek", "Wilayah", "Uraian", "Saran pemeriksaan", "Status", "Catatan pemeriksa"],
      ...filteredQualityFindings.map((finding) => {
        const review = qualityReviewById.get(finding.id);
        return [finding.id, finding.category, finding.severity, finding.title, finding.entityLabel, finding.location, finding.description, finding.suggestion, review?.status ?? "Belum diperiksa", review?.note ?? ""];
      }),
    ];
    const csv = "\uFEFF" + rows.map((row) => row.map((value) => '"' + String(value ?? "").replace(/"/g, '""') + '"').join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "quality-control-bsnpg-demo.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function openFollowupForm(row: TpsReadinessRow) {
    const plan = getTpsFollowupPlan(row);
    if (!plan) return;
    const existing = activeFollowupByTps.get(row.id);
    if (existing) {
      setFollowupNotice("TPS ini sudah memiliki tugas aktif " + existing.id + ". Perbarui tugas tersebut pada daftar tindak lanjut.");
      return;
    }
    setSelectedTpsForFollowup(row);
    setFollowupAssignee("");
    setFollowupDueDate("");
    setFollowupPriority("Sedang");
    setFollowupInstructions(plan.instructions);
    setFollowupFormError("");
    setFollowupNotice("");
  }

  function closeFollowupForm() {
    setSelectedTpsForFollowup(null);
    setFollowupFormError("");
  }

  function createFollowupTask() {
    if (!selectedTpsForFollowup) return;
    const plan = getTpsFollowupPlan(selectedTpsForFollowup);
    if (!plan) return;
    const assignee = followupAssignee.trim();
    const dueDate = followupDueDate.trim();
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
    if (!assignee) {
      setFollowupFormError("Penanggung jawab wajib diisi.");
      return;
    }
    if (!dueDate || dueDate < today) {
      setFollowupFormError("Tenggat wajib diisi dan tidak boleh berada di masa lalu.");
      return;
    }
    if (!followupInstructions.trim()) {
      setFollowupFormError("Arahan tindak lanjut wajib diisi.");
      return;
    }
    if (activeFollowupByTps.has(selectedTpsForFollowup.id)) {
      setFollowupFormError("TPS ini sudah mempunyai tugas aktif. Gunakan tugas yang tersedia agar tidak terjadi duplikasi.");
      return;
    }
    const now = new Date().toISOString();
    const taskId = "TPS-FU-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2, 7).toUpperCase();
    const task: TpsFollowupTask = {
      id: taskId,
      tpsId: selectedTpsForFollowup.id,
      city: selectedTpsForFollowup.city,
      district: selectedTpsForFollowup.district,
      village: selectedTpsForFollowup.village,
      readinessStatus: selectedTpsForFollowup.status,
      title: plan.title,
      instructions: followupInstructions.trim(),
      assignee,
      dueDate,
      priority: followupPriority,
      status: "Ditugaskan",
      createdAt: now,
      updatedAt: now,
      completionNote: "",
      completionEvidence: "",
      history: [{ changedAt: now, actor: "Administrator demo", action: "Tugas dibuat", note: "Tugas ditetapkan kepada " + assignee + " dengan tenggat " + formatDate(dueDate) + "." }],
    };
    setFollowupTasks((items) => [task, ...items]);
    setFollowupNotice("Tugas " + taskId + " berhasil dibuat untuk " + task.tpsId + ".");
    setSelectedTpsForFollowup(null);
    setFollowupFormError("");
    setFollowupAssignee("");
    setFollowupDueDate("");
    setFollowupInstructions("");
  }

  function transitionFollowupTask(taskId: string, nextStatus: TpsFollowupStatus, note: string) {
    const now = new Date().toISOString();
    setFollowupTasks((items) => items.map((task) => {
      if (task.id !== taskId) return task;
      const currentStatus = task.status;
      return {
        ...task,
        status: nextStatus,
        updatedAt: now,
        history: [{
          changedAt: now,
          actor: "Administrator demo",
          action: "Status diubah: " + currentStatus + " → " + nextStatus,
          note,
        }, ...task.history],
      };
    }));
    setFollowupNotice("Status tugas " + taskId + " diperbarui.");
    setCompletionTaskId(null);
  }

  function openCompletionForm(task: TpsFollowupTask) {
    setCompletionTaskId(task.id);
    setCompletionNote(task.completionNote || "");
    setCompletionEvidence(task.completionEvidence || "");
    setFollowupNotice("");
  }

  function saveFollowupCompletion() {
    if (!completionTaskId) return;
    const note = completionNote.trim();
    const evidence = completionEvidence.trim();
    if (note.length < 8) {
      setFollowupNotice("Catatan hasil minimal 8 karakter.");
      return;
    }
    if (evidence.length < 4) {
      setFollowupNotice("Referensi bukti penyelesaian wajib diisi.");
      return;
    }
    const now = new Date().toISOString();
    setFollowupTasks((items) => items.map((task) => {
      if (task.id !== completionTaskId) return task;
      return {
        ...task,
        status: "Selesai",
        updatedAt: now,
        completionNote: note,
        completionEvidence: evidence,
        history: [{
          changedAt: now,
          actor: "Administrator demo",
          action: "Penyelesaian dicatat",
          note: note + " · Bukti: " + evidence,
        }, ...task.history],
      };
    }));
    setFollowupNotice("Penyelesaian tugas dicatat beserta referensi bukti pada data simulasi.");
    setCompletionTaskId(null);
    setCompletionNote("");
    setCompletionEvidence("");
  }

  function exportFollowupCsv() {
    const rows = [
      ["ID Tugas", "TPS", "Kota/Kabupaten", "Kecamatan", "Kelurahan", "Masalah Kesiapan", "Tugas", "Penanggung Jawab", "Tenggat", "Prioritas", "Status", "Catatan Penyelesaian", "Referensi Bukti"],
      ...filteredFollowupTasks.map((task) => [task.id, task.tpsId, task.city, task.district, task.village, task.readinessStatus, task.title, task.assignee, task.dueDate, task.priority, task.status, task.completionNote, task.completionEvidence]),
    ];
    const csv = "\uFEFF" + rows.map((row) => row.map((value) => '"' + String(value ?? "").replace(/"/g, '""') + '"').join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "tindak-lanjut-tps-bsnpg-demo.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const latestDocuments = [...documents].sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, 4);

  const operationalAuditEvents: OperationalAuditEvent[] = [
    ...workflowHistory.map((item) => ({
      id: "workflow-" + item.id,
      module: item.module || "Workflow",
      recordTitle: item.recordTitle,
      action: item.action,
      detail: item.detail || "Detail perubahan tidak tersedia pada sumber riwayat.",
      occurredAt: item.changedAt,
      actor: "Tidak tercatat pada sumber riwayat",
      source: "Riwayat workflow",
    })),
    ...academyHistory.map((item) => ({
      id: "academy-" + item.id,
      module: "Academy",
      recordTitle: item.participantName,
      action: item.action,
      detail: item.detail || "Detail aktivitas Academy tidak tersedia.",
      occurredAt: item.changedAt,
      actor: "Tidak tercatat pada sumber riwayat",
      source: "Riwayat Academy",
    })),
    ...(electionWorkspace?.audit ?? []).map((item) => ({
      id: "election-" + item.id,
      module: "Pengamanan Suara",
      recordTitle: electionWorkspace?.period.name ?? "Periode simulasi",
      action: item.action,
      detail: item.detail || "Detail perubahan tidak tersedia.",
      occurredAt: item.createdAt,
      actor: "Tidak tercatat pada sumber riwayat",
      source: "Audit workspace pemilihan",
    })),
    ...followupTasks.flatMap((task) => task.history.map((entry, index) => ({
      id: "followup-" + task.id + "-" + entry.changedAt + "-" + index,
      module: "Tindak Lanjut TPS",
      recordTitle: task.tpsId + " · " + task.title,
      action: entry.action,
      detail: entry.note || "Tidak ada catatan tambahan.",
      occurredAt: entry.changedAt,
      actor: entry.actor || "Tidak tercatat",
      source: "Riwayat tugas TPS",
    }))),
    ...qualityReviews.flatMap((review) => review.history.map((entry, index) => {
      const finding = qualityFindings.find((item) => item.id === review.findingId);
      return {
        id: "quality-" + review.findingId + "-" + entry.changedAt + "-" + index,
        module: "Quality Control",
        recordTitle: finding?.title || review.findingId,
        action: entry.action,
        detail: entry.note || "Tidak ada catatan pemeriksaan.",
        occurredAt: entry.changedAt,
        actor: entry.actor || "Tidak tercatat",
        source: "Riwayat tinjauan QC",
      };
    })),
  ].filter((item) => Number.isFinite(Date.parse(item.occurredAt)))
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));

  const auditModuleOptions = Array.from(new Set(operationalAuditEvents.map((item) => item.module))).sort((a, b) => a.localeCompare(b, "id"));
  const auditPeriodDays = auditPeriodFilter === "all" ? null : Number(auditPeriodFilter);
  const auditPeriodStart = auditPeriodDays === null || auditNow === null ? null : auditNow - auditPeriodDays * 24 * 60 * 60 * 1000;
  const periodAuditEvents = operationalAuditEvents.filter((item) => auditPeriodStart === null || Date.parse(item.occurredAt) >= auditPeriodStart);
  const filteredAuditEvents = periodAuditEvents.filter((item) => {
    const query = auditSearch.trim().toLocaleLowerCase("id-ID");
    const searchable = [item.id, item.module, item.recordTitle, item.action, item.detail, item.actor, item.source].join(" ").toLocaleLowerCase("id-ID");
    return (!query || searchable.includes(query)) && (!auditModuleFilter || item.module === auditModuleFilter);
  });

  const nonCancelledFollowupTasks = followupTasks.filter((task) => task.status !== "Dibatalkan");
  const followupClosureRate = nonCancelledFollowupTasks.length
    ? Math.round((completedFollowupTasks.length / nonCancelledFollowupTasks.length) * 100)
    : 0;
  const completedActivityCount = activities.filter((activity) => activity.status === "Selesai").length;
  const activityCompletionRate = activities.length ? Math.round((completedActivityCount / activities.length) * 100) : 0;

  function exportOperationalAuditCsv() {
    const rows = [
      ["ID Peristiwa", "Waktu", "Modul", "Objek", "Peristiwa", "Detail", "Aktor", "Sumber"],
      ...filteredAuditEvents.map((item) => [item.id, item.occurredAt, item.module, item.recordTitle, item.action, item.detail, item.actor, item.source]),
    ];
    const csv = "\uFEFF" + rows.map((row) => row.map((value) => '"' + String(value ?? "").replace(/"/g, '""') + '"').join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "audit-trail-operasional-bsnpg-demo.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }



  const citySummary = useMemo(() => cities.map((city) => {
    const cityTps = tpsReadinessRows.filter((row) => row.city === city);
    return {
      city,
      total: cityTps.length,
      active: cityTps.filter((row) => row.managementCount >= 10).length,
      openReports: cityTps.filter((row) => row.status !== "Administrasi tercatat").length,
      administrativelyRecorded: cityTps.filter((row) => row.status === "Administrasi tercatat").length,
    };
  }), [tpsReadinessRows]);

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
        <div><span className="cc-eyebrow">MONITORING KESIAPAN TPS</span><h2>Cakupan TPS seluruh DKI Jakarta</h2></div>
        <span className="cc-section-meta">Master TPS · data lokal simulasi</span>
      </section>

      <section className="cc-map-grid">
        <div className="cc-panel cc-map-panel">
          <div className="cc-panel-heading">
            <div><strong>Peta cakupan TPS</strong><small>Pilih kota/kabupaten pada peta untuk memfilter rincian kesiapan TPS.</small></div>
            <span className="cc-mini-tag">SIMULASI</span>
          </div>
          <div className="cc-map-body">
            <JakartaOperationalMap
              citySummary={citySummary}
              selectedCity={selectedCity}
              onSelectCity={(city) => { setSelectedCity(selectedCity === city ? "" : city); setSelectedDistrict(""); setSelectedVillage(""); }}
            />
          </div>
          <div className="cc-map-footnote">
            Peta menampilkan batas wilayah administrasi; jumlah TPS dihitung dari master TPS pada workspace lokal. Titik TPS tidak diplot karena koordinat belum tersedia dan tervalidasi. Angka ini bukan data real-time atau penetapan kesiapan resmi.
          </div>
        </div>

        <aside className="cc-panel cc-region-panel">
          <div className="cc-panel-heading">
            <div><strong>Ringkasan kesiapan wilayah</strong><small>{selectedCitySummary ? selectedCitySummary.city : "Enam wilayah administrasi"}</small></div>
            {selectedCitySummary && <button type="button" onClick={() => setSelectedCity("")}>Reset</button>}
          </div>
          {citySummary.map((region, index) => (
            <button
              key={region.city}
              type="button"
              className={"cc-region-row" + (selectedCity === region.city ? " is-selected" : "")}
              aria-pressed={selectedCity === region.city}
              onClick={() => { setSelectedCity(selectedCity === region.city ? "" : region.city); setSelectedDistrict(""); setSelectedVillage(""); }}
            >
              <span className="cc-region-index">{String(index + 1).padStart(2, "0")}</span>
              <span className="cc-region-name"><strong>{region.city}</strong><small>{region.active} TPS · 10 pengurus · {region.openReports} perlu tindak lanjut</small></span>
              <strong className="cc-region-count">{region.total}</strong>
            </button>
          ))}
          <div className="cc-region-total">
            <span>TPS dalam master</span><strong>{selectedCitySummary ? selectedCitySummary.total : tpsReadinessRows.length}</strong>
          </div>
          <Link className="cc-panel-link" href="/pengelolaan-saksi">
            Buka register saksi <span aria-hidden="true">→</span>
          </Link>
        </aside>
      </section>

      <section className="cc-section-heading cc-readiness-detail-heading">
        <div><span className="cc-eyebrow">RINCIAN KESIAPAN OPERASIONAL</span><h2>Status jaringan dan administrasi per TPS</h2></div>
        <span className="cc-section-meta">{filteredTpsReadinessRows.length.toLocaleString("id-ID")} dari {tpsReadinessRows.length.toLocaleString("id-ID")} TPS</span>
      </section>

      <section className="cc-readiness-kpis" aria-label="Indikator kesiapan TPS">
        {[
          { label: "TPS master", value: tpsReadinessRows.length, note: "Cakupan dalam periode aktif" },
          { label: "Jaringan mulai terbentuk", value: tpsWithNetwork, note: "Minimal satu personel tercatat" },
          { label: "Struktur 10 pengurus", value: tpsStructureComplete, note: "Sepuluh pengurus BSNPG TPS" },
          { label: "Metadata SK tercatat", value: tpsWithRecordedMetadata, note: "Referensi administrasi tersimpan" },
          { label: "Perlu tindak lanjut", value: tpsNeedFollowup, note: "Belum memenuhi dua pemeriksaan" },
        ].map((metric) => (
          <article key={metric.label} className="cc-panel cc-readiness-kpi">
            <span>{metric.label}</span><strong>{metric.value.toLocaleString("id-ID")}</strong><small>{metric.note}</small>
          </article>
        ))}
      </section>

      <section className="cc-panel cc-readiness-panel">
        <div className="cc-panel-heading">
          <div><strong>Filter dan daftar TPS</strong><small>Telusuri kesiapan hingga tingkat kecamatan, kelurahan, dan TPS.</small></div>
          <div className="cc-readiness-actions">
            <button type="button" className="cc-readiness-export" onClick={exportTpsReadinessCsv} disabled={filteredTpsReadinessRows.length === 0}>Unduh CSV</button>
            <button type="button" className="cc-readiness-reset" onClick={() => { setSelectedCity(""); setSelectedDistrict(""); setSelectedVillage(""); setSelectedReadinessStatus(""); setTpsSearch(""); }}>Reset filter</button>
          </div>
        </div>
        <div className="cc-readiness-filters">
          <label>Kota/kabupaten
            <select aria-label="Filter kota kesiapan TPS" value={selectedCity} onChange={(event) => { setSelectedCity(event.target.value); setSelectedDistrict(""); setSelectedVillage(""); }}>
              <option value="">Semua wilayah</option>
              {cities.map((city) => <option key={city} value={city}>{city}</option>)}
            </select>
          </label>
          <label>Kecamatan
            <select aria-label="Filter kecamatan kesiapan TPS" value={selectedDistrict} onChange={(event) => { setSelectedDistrict(event.target.value); setSelectedVillage(""); }}>
              <option value="">Semua kecamatan</option>
              {districtOptions.map((district) => <option key={district} value={district}>{district}</option>)}
            </select>
          </label>
          <label>Kelurahan
            <select aria-label="Filter kelurahan kesiapan TPS" value={selectedVillage} onChange={(event) => setSelectedVillage(event.target.value)}>
              <option value="">Semua kelurahan</option>
              {villageOptions.map((village) => <option key={village} value={village}>{village}</option>)}
            </select>
          </label>
          <label>Status kesiapan
            <select aria-label="Filter status kesiapan TPS" value={selectedReadinessStatus} onChange={(event) => setSelectedReadinessStatus(event.target.value)}>
              <option value="">Semua status</option>
              {["Belum dimulai", "Pembentukan", "Struktur dasar lengkap", "Administrasi tercatat", "Perlu pemeriksaan"].map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
          </label>
          <label>Cari TPS
            <input aria-label="Cari TPS kesiapan" value={tpsSearch} onChange={(event) => setTpsSearch(event.target.value)} placeholder="Kode TPS atau wilayah…" />
          </label>
        </div>
        <div className="cc-readiness-legend">
          <span><i className="is-complete" /> Administrasi tercatat</span>
          <span><i className="is-structure" /> Struktur dasar lengkap</span>
          <span><i className="is-progress" /> Pembentukan</span>
          <span><i className="is-review" /> Perlu pemeriksaan</span>
          <span><i className="is-empty" /> Belum dimulai</span>
        </div>
        <div className="cc-readiness-table-wrap">
          <table aria-label="Daftar kesiapan TPS" className="cc-readiness-table">
            <thead><tr>
              <th>TPS</th><th>Wilayah</th><th>Jaringan personel</th><th>Metadata SK</th><th>Status operasional</th><th>Tindak lanjut</th>
            </tr></thead>
            <tbody>
              {filteredTpsReadinessRows.map((row) => {
                const tone = row.status === "Administrasi tercatat" ? "is-complete" :
                  row.status === "Struktur dasar lengkap" ? "is-structure" :
                  row.status === "Pembentukan" ? "is-progress" :
                  row.status === "Perlu pemeriksaan" ? "is-review" : "is-empty";
                return (
                  <tr key={row.id} data-tps-id={row.id}>
                    <td><strong>{row.id}</strong><small>{row.rosterCount} personel terdaftar</small></td>
                    <td><strong>{row.city}</strong><small>{row.district} · {row.village}</small></td>
                    <td><strong>{row.managementCount} / 10 pengurus</strong><small>{row.memberCount} anggota · {row.rosterCount} total personel</small></td>
                    <td>{row.decreeNumber ? <><strong>{row.decreeNumber}</strong><small>Metadata tersimpan</small></> : <small>Belum dicatat</small>}</td>
                    <td><span className={"cc-readiness-status " + tone}>{row.status}</span></td>
                    <td>
                      {row.status === "Administrasi tercatat"
                        ? <small className="cc-task-no-action">Monitoring rutin</small>
                        : activeFollowupByTps.has(row.id)
                          ? <span className="cc-task-exists">Tugas aktif</span>
                          : <button type="button" className="cc-task-create-trigger" aria-label={"Buat tindak lanjut " + row.id} onClick={() => openFollowupForm(row)}>＋ Buat tugas</button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filteredTpsReadinessRows.length === 0 && (
            <p className="cc-readiness-empty">{tpsReadinessRows.length === 0 ? "Master TPS belum tersedia pada periode simulasi ini." : "Tidak ada TPS yang cocok dengan filter."}</p>
          )}
        </div>
        <p className="cc-readiness-note">Definisi status merupakan indikator kelengkapan operasional pada preview: 10 pengurus BSNPG TPS dan pencatatan metadata SK. Status ini bukan verifikasi hukum, penerbitan SK, atau penetapan kesiapan resmi. Semua data pada layar ini tersimpan lokal di browser demo.</p>
      </section>

      {selectedTpsForFollowup && (
        <section className="cc-panel cc-task-create-panel" aria-labelledby="cc-task-create-title">
          <div className="cc-panel-heading">
            <div>
              <span className="cc-eyebrow">PENUGASAN OPERASIONAL</span>
              <strong id="cc-task-create-title">Buat tindak lanjut · {selectedTpsForFollowup.id}</strong>
              <small>{selectedTpsForFollowup.city} · {selectedTpsForFollowup.district} · {selectedTpsForFollowup.village}</small>
            </div>
            <button type="button" className="cc-readiness-reset" onClick={closeFollowupForm}>Tutup</button>
          </div>
          <div className="cc-task-create-context">
            <span>Status kesiapan saat tugas dibuat</span>
            <strong>{selectedTpsForFollowup.status}</strong>
            <b>{getTpsFollowupPlan(selectedTpsForFollowup)?.title}</b>
          </div>
          <div className="cc-task-create-fields">
            <label>Penanggung jawab *
              <input aria-label="Penanggung jawab tindak lanjut" value={followupAssignee} onChange={(event) => setFollowupAssignee(event.target.value)} placeholder="Nama PIC / koordinator" required />
            </label>
            <label>Tenggat penyelesaian *
              <input aria-label="Tenggat penyelesaian tindak lanjut" type="date" min={new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" })} value={followupDueDate} onChange={(event) => setFollowupDueDate(event.target.value)} required />
            </label>
            <label>Prioritas *
              <select aria-label="Prioritas tindak lanjut" value={followupPriority} onChange={(event) => setFollowupPriority(event.target.value as TpsFollowupPriority)}>
                {["Rendah", "Sedang", "Tinggi", "Mendesak"].map((priority) => <option key={priority} value={priority}>{priority}</option>)}
              </select>
            </label>
            <label className="cc-task-instructions">Arahan tindak lanjut *
              <textarea aria-label="Arahan tindak lanjut" value={followupInstructions} onChange={(event) => setFollowupInstructions(event.target.value)} rows={3} required />
            </label>
          </div>
          {followupFormError && <p className="cc-task-form-error" role="alert">{followupFormError}</p>}
          <div className="cc-task-create-footer">
            <span>Penugasan tersimpan pada data simulasi lokal browser ini.</span>
            <div>
              <button type="button" className="cc-readiness-reset" onClick={closeFollowupForm}>Batal</button>
              <button type="button" className="cc-task-primary" onClick={createFollowupTask}>Simpan tugas</button>
            </div>
          </div>
        </section>
      )}

      <section className="cc-task-section" aria-labelledby="cc-task-section-title">
        <div className="cc-section-heading cc-task-section-heading">
          <div><span className="cc-eyebrow">MANAJEMEN TINDAK LANJUT</span><h2 id="cc-task-section-title">Daftar pekerjaan per TPS</h2></div>
          <span className="cc-section-meta">{followupTasks.length.toLocaleString("id-ID")} tugas tercatat</span>
        </div>
        <div className="cc-task-kpis" aria-label="Ringkasan tindak lanjut TPS">
          {[
            { label: "Total tugas", value: followupTasks.length, note: "Seluruh penugasan" },
            { label: "Perlu tindakan", value: activeFollowupTasks.length, note: "Belum selesai / batal" },
            { label: "Lewat tenggat", value: overdueFollowupTasks.length, note: "Tugas aktif melewati tenggat" },
            { label: "Menunggu verifikasi", value: verificationFollowupTasks.length, note: "Menunggu pemeriksaan" },
            { label: "Selesai", value: completedFollowupTasks.length, note: "Penyelesaian dicatat" },
          ].map((metric) => (
            <article key={metric.label} className="cc-panel cc-task-kpi">
              <span>{metric.label}</span><strong>{metric.value.toLocaleString("id-ID")}</strong><small>{metric.note}</small>
            </article>
          ))}
        </div>
        <section className="cc-panel cc-task-list-panel">
          <div className="cc-panel-heading">
            <div><strong>Register tindak lanjut TPS</strong><small>Kelola penanggung jawab, tenggat, prioritas, status dan bukti penyelesaian.</small></div>
            <button type="button" className="cc-readiness-export" onClick={exportFollowupCsv} disabled={filteredFollowupTasks.length === 0}>Ekspor CSV</button>
          </div>
          {followupNotice && <p className="cc-task-notice" role="status">{followupNotice}</p>}
          <div className="cc-task-filters">
            <label>Cari tugas
              <input aria-label="Cari tindak lanjut TPS" value={taskSearch} onChange={(event) => setTaskSearch(event.target.value)} placeholder="ID tugas, TPS, PIC, wilayah…" />
            </label>
            <label>Status tugas
              <select aria-label="Filter status tindak lanjut TPS" value={taskStatusFilter} onChange={(event) => setTaskStatusFilter(event.target.value)}>
                <option value="">Semua status</option>
                {["Ditugaskan", "Dikerjakan", "Menunggu verifikasi", "Selesai", "Dibatalkan"].map((status) => <option value={status} key={status}>{status}</option>)}
              </select>
            </label>
            <label>Prioritas
              <select aria-label="Filter prioritas tindak lanjut TPS" value={taskPriorityFilter} onChange={(event) => setTaskPriorityFilter(event.target.value)}>
                <option value="">Semua prioritas</option>
                {["Rendah", "Sedang", "Tinggi", "Mendesak"].map((priority) => <option value={priority} key={priority}>{priority}</option>)}
              </select>
            </label>
          </div>
          <div className="cc-task-table-wrap">
            <table className="cc-task-table" aria-label="Daftar tindak lanjut TPS">
              <thead><tr><th>TPS dan pekerjaan</th><th>Penanggung jawab</th><th>Tenggat</th><th>Prioritas</th><th>Status</th><th>Tindakan</th></tr></thead>
              <tbody>
                {filteredFollowupTasks.map((task) => {
                  const isOverdue = task.status !== "Selesai" && task.status !== "Dibatalkan" && task.dueDate < new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
                  const statusTone = task.status === "Selesai" ? "is-done" : task.status === "Dibatalkan" ? "is-cancelled" : task.status === "Menunggu verifikasi" ? "is-review" : task.status === "Dikerjakan" ? "is-progress" : "is-assigned";
                  const priorityTone = task.priority === "Mendesak" || task.priority === "Tinggi" ? "is-high" : task.priority === "Rendah" ? "is-low" : "is-medium";
                  return (
                    <tr key={task.id} data-task-id={task.id}>
                      <td className="cc-task-main-cell">
                        <strong>{task.tpsId} · {task.title}</strong>
                        <small>{task.city} · {task.district} · {task.village}</small>
                        <small>{task.instructions}</small>
                        <details className="cc-task-history">
                          <summary>Riwayat aktivitas ({task.history.length})</summary>
                          <ol>
                            {task.history.map((entry, index) => (
                              <li key={entry.changedAt + "-" + index}>
                                <strong>{entry.action}</strong><small>{formatDate(entry.changedAt)} · {entry.actor}</small><span>{entry.note}</span>
                              </li>
                            ))}
                          </ol>
                        </details>
                        {task.status === "Selesai" && <p className="cc-task-completion-proof"><strong>Hasil:</strong> {task.completionNote}<br/><strong>Bukti:</strong> {task.completionEvidence}</p>}
                      </td>
                      <td><strong>{task.assignee}</strong><small>Dibuat {formatDate(task.createdAt)}</small></td>
                      <td><strong className={isOverdue ? "cc-task-overdue" : ""}>{formatDate(task.dueDate)}</strong>{isOverdue && <small className="cc-task-overdue-label">Lewat tenggat</small>}</td>
                      <td><span className={"cc-task-priority " + priorityTone}>{task.priority}</span></td>
                      <td><span className={"cc-task-status " + statusTone}>{task.status}</span></td>
                      <td>
                        <div className="cc-task-row-actions">
                          {task.status === "Ditugaskan" && <button type="button" onClick={() => transitionFollowupTask(task.id, "Dikerjakan", "Penanggung jawab memulai pekerjaan.")}>Mulai pengerjaan</button>}
                          {task.status === "Dikerjakan" && <button type="button" onClick={() => transitionFollowupTask(task.id, "Menunggu verifikasi", "Pekerjaan diajukan untuk pemeriksaan hasil.")}>Ajukan verifikasi</button>}
                          {task.status === "Menunggu verifikasi" && <button type="button" onClick={() => openCompletionForm(task)}>Catat penyelesaian</button>}
                          {(task.status === "Ditugaskan" || task.status === "Dikerjakan" || task.status === "Menunggu verifikasi") && <button type="button" className="is-muted" onClick={() => transitionFollowupTask(task.id, "Dibatalkan", "Tugas dibatalkan pada data simulasi.")}>Batalkan</button>}
                          {task.status === "Selesai" && <span className="cc-task-static-action">Tuntas</span>}
                          {task.status === "Dibatalkan" && <span className="cc-task-static-action">Dibatalkan</span>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredFollowupTasks.length === 0 && <p className="cc-readiness-empty">{followupTasks.length === 0 ? "Belum ada tugas. Buat tindak lanjut dari baris TPS pada tabel kesiapan operasional." : "Tidak ada tugas yang cocok dengan filter."}</p>}
          </div>
          {completionTaskId && (
            <div className="cc-task-completion-panel">
              <div><strong>Catat penyelesaian tugas</strong><small>Status hanya dapat ditutup setelah catatan hasil dan referensi bukti diisi.</small></div>
              <label>Catatan hasil *
                <textarea aria-label="Catatan hasil penyelesaian" value={completionNote} onChange={(event) => setCompletionNote(event.target.value)} rows={3} placeholder="Jelaskan tindakan yang sudah dilakukan…" />
              </label>
              <label>Referensi bukti *
                <input aria-label="Referensi bukti penyelesaian" value={completionEvidence} onChange={(event) => setCompletionEvidence(event.target.value)} placeholder="Nomor dokumen, nama file, atau tautan referensi" />
              </label>
              <div className="cc-task-create-footer">
                <span>Referensi bukti dicatat sebagai teks; belum ada unggah berkas pada fase ini.</span>
                <div>
                  <button type="button" className="cc-readiness-reset" onClick={() => setCompletionTaskId(null)}>Batal</button>
                  <button type="button" className="cc-task-primary" onClick={saveFollowupCompletion}>Simpan penyelesaian</button>
                </div>
              </div>
            </div>
          )}
          <p className="cc-readiness-note">Riwayat tugas dan pembaruan status tersimpan lokal pada browser demo. Tahap verifikasi belum memakai persetujuan multi-level; referensi bukti belum diperiksa otomatis dan tidak menggantikan dokumen resmi.</p>
        </section>
      </section>

      <section className="cc-section-heading cc-qc-heading">
        <div><span className="cc-eyebrow">PEMERIKSAAN DATA · QUALITY CONTROL</span><h2>Quality Control & Validasi Data</h2></div>
        <span className="cc-section-meta">{filteredQualityFindings.length.toLocaleString("id-ID")} dari {qualityFindings.length.toLocaleString("id-ID")} temuan</span>
      </section>

      <section className="cc-qc-section" aria-label="Quality Control dan Validasi Data">
        <div className="cc-qc-kpis">
          <article className="cc-panel"><span>Temuan terbuka</span><strong>{qcOpenCount.toLocaleString("id-ID")}</strong><small>Belum selesai atau belum dikecualikan</small></article>
          <article className="cc-panel"><span>Prioritas tinggi</span><strong>{qcHighCount.toLocaleString("id-ID")}</strong><small>Perlu diperiksa lebih dahulu</small></article>
          <article className="cc-panel"><span>Belum diperiksa</span><strong>{qcUnreviewedCount.toLocaleString("id-ID")}</strong><small>Belum ada keputusan pemeriksa</small></article>
          <article className="cc-panel"><span>Selesai / dikecualikan</span><strong>{qcResolvedCount.toLocaleString("id-ID")}</strong><small>Sudah diberi keputusan dan catatan</small></article>
        </div>

        <div className="cc-panel cc-qc-register-panel">
          <div className="cc-panel-heading">
            <div><strong>Register temuan validasi</strong><small>Setiap indikasi memerlukan pemeriksaan manusia sebelum data sumber diubah.</small></div>
            <button type="button" className="cc-readiness-export" onClick={exportQualityFindingsCsv} disabled={filteredQualityFindings.length === 0}>Ekspor temuan CSV</button>
          </div>
          {qualityNotice && <p className="cc-qc-notice" role="status">{qualityNotice}</p>}
          <div className="cc-qc-filters">
            <label>Cari temuan
              <input aria-label="Cari temuan validasi" value={qualitySearch} onChange={(event) => setQualitySearch(event.target.value)} placeholder="ID, nama, TPS, kategori, wilayah…" />
            </label>
            <label>Tingkat
              <select aria-label="Filter tingkat temuan" value={qualitySeverityFilter} onChange={(event) => setQualitySeverityFilter(event.target.value)}>
                <option value="">Semua tingkat</option>
                {["Tinggi", "Sedang", "Rendah"].map((severity) => <option value={severity} key={severity}>{severity}</option>)}
              </select>
            </label>
            <label>Status pemeriksaan
              <select aria-label="Filter status pemeriksaan" value={qualityStatusFilter} onChange={(event) => setQualityStatusFilter(event.target.value)}>
                <option value="">Semua status</option>
                {["Belum diperiksa", "Ditinjau", "Perlu koreksi", "Selesai", "Dikecualikan"].map((status) => <option value={status} key={status}>{status}</option>)}
              </select>
            </label>
            <button type="button" className="cc-readiness-reset" onClick={() => { setQualitySearch(""); setQualitySeverityFilter(""); setQualityStatusFilter(""); }}>Reset filter</button>
          </div>

          <div className="cc-qc-table-wrap">
            <table className="cc-qc-table" aria-label="Daftar temuan validasi data">
              <thead><tr><th>Temuan dan objek</th><th>Tingkat</th><th>Status</th><th>Tindakan pemeriksaan</th></tr></thead>
              <tbody>
                {filteredQualityFindings.map((finding) => {
                  const review = qualityReviewById.get(finding.id);
                  const draft = qualityDrafts[finding.id] ?? { status: review?.status ?? "Belum diperiksa", note: review?.note ?? "" };
                  const severityClass = finding.severity === "Tinggi" ? "is-high" : finding.severity === "Sedang" ? "is-medium" : "is-low";
                  return (
                    <tr key={finding.id} data-qc-finding-id={finding.id}>
                      <td className="cc-qc-main-cell">
                        <strong>{finding.title}</strong>
                        <small>{finding.category} · {finding.entityLabel}</small>
                        <small>{finding.location}</small>
                        <p>{finding.description}</p>
                        <details><summary>Saran pemeriksaan</summary><p>{finding.suggestion}</p></details>
                      </td>
                      <td><span className={"cc-qc-severity " + severityClass}>{finding.severity}</span></td>
                      <td>
                        <select aria-label={"Status pemeriksaan " + finding.id} value={draft.status} onChange={(event) => updateQualityDraft(finding.id, { status: event.target.value as QualityFindingStatus })}>
                          {["Belum diperiksa", "Ditinjau", "Perlu koreksi", "Selesai", "Dikecualikan"].map((status) => <option value={status} key={status}>{status}</option>)}
                        </select>
                        {review && <small className="cc-qc-last-review">Pembaruan {formatDate(review.updatedAt)} · {review.actor}</small>}
                      </td>
                      <td className="cc-qc-review-cell">
                        <textarea aria-label={"Catatan pemeriksaan " + finding.id} value={draft.note} onChange={(event) => updateQualityDraft(finding.id, { note: event.target.value })} rows={3} placeholder="Tuliskan hasil konfirmasi atau alasan pengecualian…" />
                        <button type="button" className="cc-task-primary" onClick={() => saveQualityReview(finding.id)}>Simpan tinjauan</button>
                        {review?.history?.length ? (
                          <details className="cc-qc-history">
                            <summary>Riwayat tinjauan ({review.history.length})</summary>
                            <ol>{review.history.map((entry, index) => <li key={entry.changedAt + "-" + index}><strong>{entry.action}</strong><small>{formatDate(entry.changedAt)} · {entry.actor}</small><span>{entry.note}</span></li>)}</ol>
                          </details>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredQualityFindings.length === 0 && <p className="cc-readiness-empty">{qualityFindings.length === 0 ? "Belum ada indikasi berdasarkan field demo yang tersedia." : "Tidak ada temuan yang cocok dengan filter."}</p>}
          </div>
          <p className="cc-readiness-note">Pemeriksaan ini hanya membaca field pada data demo lokal. Kesamaan email/telepon, penempatan yang berbeda, atau referensi SK/jaringan yang tidak cocok adalah indikator untuk diverifikasi, bukan kesimpulan bahwa data pasti salah. Daftar ini bukan checklist legal atau bukti penerbitan SK. Tidak ada record yang diubah otomatis; tinjauan dan riwayatnya tersimpan di browser ini dan belum tersinkron ke Supabase.</p>
        </div>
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

      <section className="cc-section-heading cc-audit-heading">
        <div><span className="cc-eyebrow">AUDIT TRAIL · OPERATIONAL PERFORMANCE</span><h2>Audit Trail & Monitoring Kinerja Operasional</h2></div>
        <span className="cc-section-meta">{filteredAuditEvents.length.toLocaleString("id-ID")} dari {periodAuditEvents.length.toLocaleString("id-ID")} peristiwa</span>
      </section>

      <section className="cc-audit-workspace" aria-label="Audit Trail dan Monitoring Kinerja Operasional">
        <div className="cc-audit-performance" aria-label="Snapshot kinerja operasional">
          <article className="cc-panel">
            <span>Kegiatan selesai</span><strong>{activityCompletionRate}%</strong>
            <small>{completedActivityCount} dari {activities.length} kegiatan pada koleksi saat ini</small>
          </article>
          <article className="cc-panel">
            <span>Penyelesaian tugas TPS</span><strong>{followupClosureRate}%</strong>
            <small>{completedFollowupTasks.length} selesai · {activeFollowupTasks.length} masih aktif · pembatalan dikecualikan</small>
          </article>
          <article className="cc-panel">
            <span>Tugas lewat tenggat</span><strong>{overdueFollowupTasks.length}</strong>
            <small>Dari tugas yang masih aktif</small>
          </article>
          <article className="cc-panel">
            <span>Temuan QC terbuka</span><strong>{qcOpenCount}</strong>
            <small>Belum selesai atau belum dikecualikan</small>
          </article>
          <article className="cc-panel">
            <span>Laporan lapangan terbuka</span><strong>{fieldReportsOpen.length}</strong>
            <small>{urgentReports} berprioritas tinggi atau mendesak</small>
          </article>
        </div>

        <div className="cc-panel cc-audit-register-panel">
          <div className="cc-panel-heading">
            <div><strong>Register audit lintas modul</strong><small>Peristiwa yang memiliki catatan pada sumber riwayat yang tersedia.</small></div>
            <button type="button" className="cc-readiness-export" onClick={exportOperationalAuditCsv} disabled={filteredAuditEvents.length === 0}>Ekspor audit CSV</button>
          </div>
          <div className="cc-audit-filters">
            <label>Periode
              <select aria-label="Filter periode audit" value={auditPeriodFilter} onChange={(event) => {
                const nextPeriod = event.target.value as "7" | "30" | "90" | "all";
                setAuditPeriodFilter(nextPeriod);
                setAuditNow(nextPeriod === "all" ? null : Date.now());
              }}>
                <option value="7">7 hari terakhir</option>
                <option value="30">30 hari terakhir</option>
                <option value="90">90 hari terakhir</option>
                <option value="all">Seluruh riwayat</option>
              </select>
            </label>
            <label>Modul
              <select aria-label="Filter modul audit" value={auditModuleFilter} onChange={(event) => setAuditModuleFilter(event.target.value)}>
                <option value="">Semua modul</option>
                {auditModuleOptions.map((module) => <option value={module} key={module}>{module}</option>)}
              </select>
            </label>
            <label>Cari peristiwa
              <input aria-label="Cari audit trail" value={auditSearch} onChange={(event) => setAuditSearch(event.target.value)} placeholder="Objek, tindakan, detail, aktor…" />
            </label>
            <button type="button" className="cc-readiness-reset" onClick={() => { setAuditPeriodFilter("all"); setAuditNow(null); setAuditModuleFilter(""); setAuditSearch(""); }}>Reset</button>
          </div>
          <div className="cc-audit-table-wrap">
            <table className="cc-audit-table" aria-label="Register audit operasional">
              <thead><tr><th>Waktu</th><th>Modul dan objek</th><th>Peristiwa dan detail</th><th>Aktor</th></tr></thead>
              <tbody>
                {filteredAuditEvents.map((item) => (
                  <tr key={item.id} data-audit-event-id={item.id}>
                    <td><strong>{formatDate(item.occurredAt)}</strong><small>{new Date(item.occurredAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })} WIB</small></td>
                    <td><span className="cc-audit-module">{item.module}</span><strong>{item.recordTitle}</strong><small>{item.source}</small></td>
                    <td><strong>{item.action}</strong><p>{item.detail}</p></td>
                    <td><span className={item.actor.startsWith("Tidak tercatat") ? "cc-audit-actor is-unattributed" : "cc-audit-actor"}>{item.actor}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredAuditEvents.length === 0 && <p className="cc-readiness-empty">{operationalAuditEvents.length === 0 ? "Belum ada peristiwa audit yang tersimpan pada sumber lokal." : "Tidak ada peristiwa yang cocok dengan filter."}</p>}
          </div>
          <p className="cc-audit-note">Snapshot kinerja memakai status koleksi saat ini dan tidak dibatasi filter periode. Register audit hanya memuat perubahan yang memang tersimpan di riwayat modul; sumber yang tidak menyimpan identitas pelaku ditampilkan sebagai “Tidak tercatat”. Data demo tetap lokal di browser, bukan audit log server yang immutable atau multi-user.</p>
        </div>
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
