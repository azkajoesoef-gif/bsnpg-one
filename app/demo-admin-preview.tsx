"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { organizationBureaus, additionalOrganizationUnits, coreLeadershipPositions } from "@/lib/organization-structure";
import { demoPersonel, demoTrainingPrograms, demoSeedVersion } from "@/lib/demo-dataset";
import { useDemoCollection } from "@/lib/use-demo-collection";
import { demoActivities, demoDocuments, demoReports, type DemoActivity, type DemoDocument, type DemoReport } from "@/lib/prototype-data";
import { InputField, InputFlowModal, InputReview, InputSelect, type InputFlowStep } from "@/app/input-flow";

type PreviewModule = "personel" | "organisasi" | "academy";
type PersonStatus = "Aktif" | "Perlu verifikasi" | "Cuti" | "Nonaktif";
type DemoPerson = (typeof demoPersonel)[number];
type DemoProgram = { id: string; title: string; type: string; date: string; people: number; progress: number; status: string };
type AcademyAttendance = "Belum direkap" | "Hadir" | "Izin" | "Tidak hadir";
type AcademyResult = "Belum dinilai" | "Lulus" | "Tidak lulus";
type AcademyCertificateStatus = "Belum memenuhi" | "Siap dicatat (simulasi)" | "Dicatat (simulasi)";
type DemoAcademyEnrollment = {
  id: string;
  programId: string;
  personId: string;
  personName: string;
  personUnit: string;
  personRegion: string;
  enrolledAt: string;
  attendance: AcademyAttendance;
  score: number | null;
  evaluationNote: string;
  result: AcademyResult;
  certificateStatus: AcademyCertificateStatus;
  certificateCode: string | null;
};
type AcademyHistoryItem = {
  id: string;
  programId: string;
  participantName: string;
  action: string;
  detail: string;
  changedAt: string;
};
type DemoBureau = { name: string; sections: string[]; headPersonId?: string | null };
type PlacementHistoryItem = {
  id: string;
  personId: string;
  personName: string;
  fromUnit: string | null;
  fromSection: string | null;
  toUnit: string;
  toSection: string;
  changedAt: string;
  changedBy: string;
  reason: string;
};
type OrganizationHistoryItem = {
  id: string;
  action: string;
  unitKind: string;
  unitName: string;
  previousName: string | null;
  parent: string;
  changedAt: string;
  changedBy: string;
  detail: string;
};
type LeadershipAssignment = { position: string; personId: string };

const moduleCopy: Record<PreviewModule, { eyebrow: string; title: string; description: string }> = {
  personel: {
    eyebrow: "MANAJEMEN PERSONEL",
    title: "Direktori Personel",
    description: "Data profil, penempatan unit, jabatan, dan status administrasi dalam satu ruang kerja.",
  },
  organisasi: {
    eyebrow: "TATA KELOLA ORGANISASI",
    title: "Struktur Organisasi",
    description: "Susun biro, bagian, dan unit pendukung dalam konfigurasi organisasi simulasi.",
  },
  academy: {
    eyebrow: "PENGEMBANGAN KAPASITAS",
    title: "BSNPG Academy",
    description: "Rencanakan katalog program, jadwal, kapasitas, dan status pembelajaran.",
  },
};

const regions = ["Jakarta Pusat", "Jakarta Utara", "Jakarta Barat", "Jakarta Selatan", "Jakarta Timur", "Kepulauan Seribu"];
const personStatuses: PersonStatus[] = ["Aktif", "Perlu verifikasi", "Cuti", "Nonaktif"];
const programTypes = ["Pelatihan dasar", "Kelas teknis", "Workshop", "E-learning", "Simulasi", "Orientasi"];
const programStatuses = ["Direncanakan", "Pendaftaran", "Berlangsung", "Selesai"];
const academyPassingScore = 70;

type EditableUnit = {
  kind: "Biro" | "Bagian" | "Unit pendukung";
  name: string;
  parent: string;
};

function parseCsvRows(source: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const input = source.replace(/^\uFEFF/, "");

  for (let index = 0; index < input.length; index += 1) {
    const character = input[index];
    if (character === '"') {
      if (quoted && input[index + 1] === '"') {
        field += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === "," && !quoted) {
      row.push(field);
      field = "";
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && input[index + 1] === "\n") index += 1;
      row.push(field);
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }

  row.push(field);
  if (row.some((value) => value.trim())) rows.push(row);
  return rows;
}

function normalizeCsvHeader(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("id-ID").replace(/[^a-z0-9]/g, "");
}

function makeId(prefix: string) {
  return prefix + "-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
}

function formatDemoDate(value: string) {
  if (!value) return "Tanggal belum ditentukan";
  const parsed = new Date(value.length === 10 ? value + "T00:00:00" : value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("id-ID", {
    day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Jakarta",
  });
}

function Stat({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <article className="demo-workspace-stat"><span>{label}</span><strong>{value}</strong><small>{detail}</small></article>;
}
function StatusPill({ value }: { value: string }) {
  const state = value === "Aktif" || value === "Berlangsung" || value === "Selesai" ? "is-positive" : value === "Perlu verifikasi" || value === "Pendaftaran" ? "is-attention" : "is-neutral";
  return <span className={"demo-status-pill " + state}>{value}</span>;
}
function WorkspacePanel({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return <section className="demo-workspace-panel"><div className="demo-workspace-panel-heading"><span>{title}</span>{action}</div>{children}</section>;
}
function FormGrid({ children }: { children: React.ReactNode }) {
  return <div className="input-flow-grid">{children}</div>;
}
function ReviewRows({ rows }: { rows: Array<[string, string]> }) {
  return <InputReview rows={rows}/>;
}

export function DemoAdminPreview({ module }: { module: PreviewModule }) {
  const [people, setPeople, peopleReady] = useDemoCollection<DemoPerson>("bsnpg-one-demo-personnel-v1" + "-" + demoSeedVersion, demoPersonel);
  const [programs, setPrograms, programsReady] = useDemoCollection<DemoProgram>("bsnpg-one-demo-programs-v1" + "-" + demoSeedVersion, demoTrainingPrograms);
  const [academyEnrollments, setAcademyEnrollments, academyEnrollmentsReady] = useDemoCollection<DemoAcademyEnrollment>("bsnpg-one-demo-academy-enrollments-v1-" + demoSeedVersion, []);
  const [academyHistory, setAcademyHistory, academyHistoryReady] = useDemoCollection<AcademyHistoryItem>("bsnpg-one-demo-academy-history-v1-" + demoSeedVersion, []);
  const [activities, , activitiesReady] = useDemoCollection<DemoActivity>("bsnpg-one-demo-activities-" + demoSeedVersion, demoActivities);
  const [reports, , reportsReady] = useDemoCollection<DemoReport>("bsnpg-one-demo-reports-" + demoSeedVersion, demoReports);
  const [documents, , documentsReady] = useDemoCollection<DemoDocument>("bsnpg-one-demo-documents-" + demoSeedVersion, demoDocuments);
  const [bureaus, setBureaus, bureausReady] = useDemoCollection<DemoBureau>("bsnpg-one-demo-bureaus-v1" + "-" + demoSeedVersion, organizationBureaus.map((item) => ({ name: item.name, sections: [...item.sections], headPersonId: null })));
  const [supportUnits, setSupportUnits, supportUnitsReady] = useDemoCollection<string>("bsnpg-one-demo-support-units-v1" + "-" + demoSeedVersion, [...additionalOrganizationUnits]);
  const [placementHistory, setPlacementHistory, placementHistoryReady] = useDemoCollection<PlacementHistoryItem>("bsnpg-one-demo-placement-history-" + demoSeedVersion, []);
  const [organizationHistory, setOrganizationHistory, organizationHistoryReady] = useDemoCollection<OrganizationHistoryItem>("bsnpg-one-demo-organization-history-" + demoSeedVersion, []);
  const [leadershipAssignments, setLeadershipAssignments, leadershipAssignmentsReady] = useDemoCollection<LeadershipAssignment>("bsnpg-one-demo-leadership-assignments-" + demoSeedVersion, []);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("Semua status");
  const [unitFilter, setUnitFilter] = useState("Semua biro");
  const [sectionFilter, setSectionFilter] = useState("Semua bagian");
  const [regionFilter, setRegionFilter] = useState("Semua wilayah");
  const [page, setPage] = useState(1);
  const importInputRef = useRef<HTMLInputElement>(null);
  const [selectedPersonId, setSelectedPersonId] = useState(demoPersonel[0]?.id ?? "");
  const [selectedPersonTab, setSelectedPersonTab] = useState<"profil" | "riwayat">("profil");
  const [selectedBureauIndex, setSelectedBureauIndex] = useState<number | null>(0);
  const [selectedProgramId, setSelectedProgramId] = useState(demoTrainingPrograms[0]?.id ?? "");
  const [academyParticipantId, setAcademyParticipantId] = useState("");
  const [showPersonForm, setShowPersonForm] = useState(false);
  const [editingPersonId, setEditingPersonId] = useState<string | null>(null);
  const [showProgramForm, setShowProgramForm] = useState(false);
  const [editingProgramId, setEditingProgramId] = useState<string | null>(null);
  const [showUnitForm, setShowUnitForm] = useState(false);
  const [editingUnit, setEditingUnit] = useState<EditableUnit | null>(null);
  const [unitFormError, setUnitFormError] = useState("");
  const [notice, setNotice] = useState("");
  const pageSize = 10;

  const [personName, setPersonName] = useState("");
  const [personEmail, setPersonEmail] = useState("");
  const [personPhone, setPersonPhone] = useState("");
  const [personPosition, setPersonPosition] = useState("");
  const [personUnit, setPersonUnit] = useState("");
  const [personSection, setPersonSection] = useState("");
  const [personRegion, setPersonRegion] = useState("");
  const [personStatus, setPersonStatus] = useState<PersonStatus>("Perlu verifikasi");

  const [programTitle, setProgramTitle] = useState("");
  const [programType, setProgramType] = useState("");
  const [programDate, setProgramDate] = useState("");
  const [programPeople, setProgramPeople] = useState("30");
  const [programProgress, setProgramProgress] = useState("0");
  const [programStatus, setProgramStatus] = useState("Direncanakan");

  const [unitType, setUnitType] = useState("Bagian");
  const [unitName, setUnitName] = useState("");
  const [unitParent, setUnitParent] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      if (params.get("buat") !== "1") return;

      if (module === "personel") {
        setEditingPersonId(null);
        setPersonName("");
        setPersonEmail("");
        setPersonPhone("");
        setPersonPosition("");
        setPersonUnit(bureaus[0]?.name ?? "");
        setPersonSection(bureaus[0]?.sections[0] ?? "");
        setPersonRegion("");
        setPersonStatus("Perlu verifikasi");
        setShowPersonForm(true);
        setNotice("");
      } else if (module === "organisasi") {
        setUnitType("Bagian");
        setUnitParent(bureaus[0]?.name ?? "");
        setUnitName("");
        setShowUnitForm(true);
        setNotice("");
      } else if (module === "academy") {
        setEditingProgramId(null);
        setProgramTitle("");
        setProgramType("");
        setProgramDate("");
        setProgramPeople("30");
        setProgramProgress("0");
        setProgramStatus("Direncanakan");
        setShowProgramForm(true);
        setNotice("");
      }

      params.delete("buat");
      const query = params.toString();
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + (query ? "?" + query : "") + window.location.hash
      );
    }, 0);

    return () => window.clearTimeout(timer);
  }, [module, bureaus]);

  const sectionOptions = useMemo(() => {
    const source = unitFilter === "Semua biro"
      ? bureaus.flatMap((bureau) => bureau.sections)
      : bureaus.find((bureau) => bureau.name === unitFilter)?.sections ?? [];
    return Array.from(new Set(source)).sort((first, second) => first.localeCompare(second, "id"));
  }, [bureaus, unitFilter]);

  const peopleFiltered = useMemo(() => people.filter((person) => {
    const query = search.trim().toLocaleLowerCase("id-ID");
    const matchesQuery = !query || [person.id, person.name, person.position, person.unit, person.section, person.region, person.email].join(" ").toLocaleLowerCase("id-ID").includes(query);
    return matchesQuery &&
      (status === "Semua status" || person.status === status) &&
      (unitFilter === "Semua biro" || person.unit === unitFilter) &&
      (sectionFilter === "Semua bagian" || person.section === sectionFilter) &&
      (regionFilter === "Semua wilayah" || person.region === regionFilter);
  }), [people, search, status, unitFilter, sectionFilter, regionFilter]);

  const programsFiltered = useMemo(() => programs.filter((program) => {
    const query = search.trim().toLocaleLowerCase("id-ID");
    const matchesQuery = !query || [program.id, program.title, program.type, program.date].join(" ").toLocaleLowerCase("id-ID").includes(query);
    return matchesQuery && (status === "Semua status" || program.status === status);
  }), [programs, search, status]);

  const selectedPerson = people.find((person) => person.id === selectedPersonId) ?? peopleFiltered[0];
  const selectedPersonHistory = selectedPerson
    ? placementHistory.filter((item) => item.personId === selectedPerson.id).sort((a, b) => b.changedAt.localeCompare(a.changedAt))
    : [];
  const selectedBureau = selectedBureauIndex === null ? null : bureaus[selectedBureauIndex];
  const selectedBureauPeople = selectedBureau ? people.filter((person) => person.unit === selectedBureau.name) : [];
  const selectedBureauHistory = selectedBureau
    ? organizationHistory.filter((item) => item.unitName === selectedBureau.name || item.previousName === selectedBureau.name || item.parent === selectedBureau.name).slice(0, 8)
    : [];
  const selectedBureauAliases = useMemo(() => {
    const aliases = new Set<string>();
    if (!selectedBureau) return aliases;
    aliases.add(selectedBureau.name);
    let expanded = true;
    while (expanded) {
      expanded = false;
      for (const item of organizationHistory) {
        if (item.unitKind === "Biro" && aliases.has(item.unitName) && item.previousName && !aliases.has(item.previousName)) {
          aliases.add(item.previousName);
          expanded = true;
        }
      }
    }
    return aliases;
  }, [selectedBureau, organizationHistory]);
  const selectedBureauActivities = useMemo(() => selectedBureau
    ? activities.filter((activity) => activity.ownerUnit && selectedBureauAliases.has(activity.ownerUnit)).sort((a, b) => b.date.localeCompare(a.date))
    : [], [selectedBureau, activities, selectedBureauAliases]);
  const selectedBureauActivityIds = useMemo(() => new Set(selectedBureauActivities.map((activity) => activity.id)), [selectedBureauActivities]);
  const selectedBureauReports = useMemo(() => reports
    .filter((report) => Boolean(report.relatedActivityId && selectedBureauActivityIds.has(report.relatedActivityId)))
    .sort((a, b) => b.date.localeCompare(a.date)), [reports, selectedBureauActivityIds]);
  const selectedBureauReportIds = useMemo(() => new Set(selectedBureauReports.map((report) => report.id)), [selectedBureauReports]);
  const selectedBureauDocuments = useMemo(() => selectedBureau
    ? documents.filter((document) => Boolean(
      (document.ownerUnit && selectedBureauAliases.has(document.ownerUnit)) ||
      (document.relatedActivityId && selectedBureauActivityIds.has(document.relatedActivityId)) ||
      (document.relatedReportId && selectedBureauReportIds.has(document.relatedReportId))
    )).sort((a, b) => b.date.localeCompare(a.date))
    : [], [selectedBureau, documents, selectedBureauAliases, selectedBureauActivityIds, selectedBureauReportIds]);
  const selectedBureauAcademyPrograms = useMemo(() => selectedBureau
    ? programs.map((program) => ({
      program,
      enrollments: academyEnrollments.filter((item) => item.programId === program.id && selectedBureauAliases.has(item.personUnit)),
    })).filter((item) => item.enrollments.length > 0)
    : [], [selectedBureau, programs, academyEnrollments, selectedBureauAliases]);
  const selectedProgram = programs.find((program) => program.id === selectedProgramId) ?? programsFiltered[0];
  const selectedProgramEnrollments = selectedProgram
    ? academyEnrollments.filter((item) => item.programId === selectedProgram.id).sort((a, b) => a.personName.localeCompare(b.personName, "id"))
    : [];
  const activeAcademyPeople = people.filter((person) => person.status === "Aktif");
  const academyAttendanceCount = academyEnrollments.filter((item) => item.attendance === "Hadir").length;
  const academyPassedCount = academyEnrollments.filter((item) => item.result === "Lulus").length;
  const academyCertificateCount = academyEnrollments.filter((item) => item.certificateStatus === "Dicatat (simulasi)").length;
  const activePeople = people.filter((person) => person.status === "Aktif").length;
  const reviewPeople = people.filter((person) => person.status === "Perlu verifikasi").length;
  const inactivePeople = people.filter((person) => person.status === "Cuti" || person.status === "Nonaktif").length;
  const participants = programs.reduce((sum, program) => sum + program.people, 0);
  const averageProgress = programs.length ? Math.round(programs.reduce((sum, program) => sum + program.progress, 0) / programs.length) : 0;
  const completedPrograms = programs.filter((program) => program.status === "Selesai").length;
  const sectionCount = bureaus.reduce((sum, bureau) => sum + bureau.sections.length, 0);
  const pageCount = Math.max(1, Math.ceil(peopleFiltered.length / pageSize));
  const visiblePeople = peopleFiltered.slice((page - 1) * pageSize, page * pageSize);

  function openNewPerson() {
    setEditingPersonId(null); setPersonName(""); setPersonEmail(""); setPersonPhone("");
    setPersonPosition(""); setPersonUnit(bureaus[0]?.name ?? ""); setPersonSection(bureaus[0]?.sections[0] ?? "");
    setPersonRegion(""); setPersonStatus("Perlu verifikasi"); setShowPersonForm(true); setNotice("");
  }
  function openEditPerson(person: DemoPerson) {
    setSelectedPersonTab("profil");
    setEditingPersonId(person.id); setPersonName(person.name); setPersonEmail(person.email);
    setPersonPhone(person.phone); setPersonPosition(person.position); setPersonUnit(person.unit);
    setPersonSection(person.section); setPersonRegion(person.region); setPersonStatus(person.status);
    setShowPersonForm(true); setNotice("");
  }

  function togglePersonStatus(person: DemoPerson) {
    const nextStatus: PersonStatus = person.status === "Nonaktif" ? "Aktif" : "Nonaktif";
    if (nextStatus === "Nonaktif" && !window.confirm(`Nonaktifkan profil ${person.name}? Riwayat dan hubungan unit akan tetap disimpan.`)) return;
    setPeople((items) => items.map((item) => item.id === person.id ? { ...item, status: nextStatus } : item));
    setNotice(nextStatus === "Nonaktif"
      ? `Profil ${person.name} dinonaktifkan. Identitas, penempatan, dan riwayatnya tetap dipertahankan.`
      : `Profil ${person.name} diaktifkan kembali pada data simulasi.`);
  }

  function csvCell(value: string | number) {
    return `"${String(value).replace(/"/g, '""')}"`;
  }

  function downloadCsv(filename: string, rows: Array<Array<string | number>>) {
    const csv = "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportPeople() {
    const header = ["ID", "Nama", "Jabatan", "Biro", "Bagian", "Wilayah", "Status", "Email", "Telepon", "Tanggal Bergabung"];
    const rows = peopleFiltered.map((person) => [
      person.id, person.name, person.position, person.unit, person.section, person.region,
      person.status, person.email, person.phone, person.joinedAt,
    ]);
    downloadCsv("bsnpg-personel-simulasi.csv", [header, ...rows]);
    setNotice(`Ekspor CSV dibuat untuk ${peopleFiltered.length} profil sesuai filter aktif. File berisi data simulasi.`);
  }

  function downloadPeopleTemplate() {
    downloadCsv("template-import-personel-bsnpg.csv", [[
      "nama", "jabatan", "biro", "bagian", "wilayah", "email", "telepon", "status",
    ], [
      "Contoh Personel", "Staf Administrasi", bureaus[0]?.name ?? "", bureaus[0]?.sections[0] ?? "",
      regions[0], "contoh@example.test", "081234567890", "Perlu verifikasi",
    ]]);
  }

  async function importPeople(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    try {
      const rows = parseCsvRows(await file.text());
      if (rows.length < 2) throw new Error("CSV harus memuat header dan minimal satu baris data.");

      const headers = rows[0].map(normalizeCsvHeader);
      const column = (aliases: string[]) => aliases.map((alias) => headers.indexOf(alias)).find((index) => index >= 0) ?? -1;
      const columns = {
        name: column(["nama", "namalengkap", "name", "fullname"]),
        position: column(["jabatan", "position"]),
        unit: column(["biro", "unit"]),
        section: column(["bagian", "section"]),
        region: column(["wilayah", "region"]),
        email: column(["email", "surel"]),
        phone: column(["telepon", "nomortelepon", "phone", "kontak"]),
        status: column(["status"]),
      };
      const required = ["name", "position", "unit", "section", "region"] as const;
      const missing = required.filter((key) => columns[key] < 0);
      if (missing.length) {
        throw new Error("Kolom wajib belum lengkap. Gunakan template: nama, jabatan, biro, bagian, wilayah.");
      }

      const duplicateKey = (person: Pick<DemoPerson, "name" | "unit" | "section" | "email" | "phone">) => {
        const email = person.email.trim().toLocaleLowerCase("id-ID");
        const phone = person.phone.replace(/\D/g, "");
        return email ? "email:" + email : phone ? "phone:" + phone : "person:" + [person.name, person.unit, person.section].join("|").toLocaleLowerCase("id-ID");
      };
      const known = new Set(people.map(duplicateKey));
      const imported: DemoPerson[] = [];
      let skipped = 0;

      for (const row of rows.slice(1)) {
        const value = (index: number) => index >= 0 ? (row[index] ?? "").trim() : "";
        const name = value(columns.name);
        const position = value(columns.position);
        const unit = bureaus.find((bureau) => bureau.name.toLocaleLowerCase("id-ID") === value(columns.unit).toLocaleLowerCase("id-ID"))?.name ?? "";
        const section = value(columns.section);
        const region = regions.find((item) => item.toLocaleLowerCase("id-ID") === value(columns.region).toLocaleLowerCase("id-ID")) ?? "";
        const email = value(columns.email);
        const phone = value(columns.phone);
        const validSection = bureaus.find((bureau) => bureau.name === unit)?.sections.includes(section) ?? false;
        if (!name || !position || !unit || !validSection || !region) {
          skipped += 1;
          continue;
        }

        const requestedStatus = value(columns.status);
        const personStatusValue = personStatuses.find((item) => item.toLocaleLowerCase("id-ID") === requestedStatus.toLocaleLowerCase("id-ID")) ?? "Perlu verifikasi";
        const candidate: DemoPerson = {
          id: makeId("DEMO-IMP"),
          name,
          position,
          unit,
          section,
          region,
          email,
          phone,
          status: personStatusValue,
          joinedAt: new Date().toISOString(),
        };
        const key = duplicateKey(candidate);
        if (known.has(key)) {
          skipped += 1;
          continue;
        }
        known.add(key);
        imported.push(candidate);
      }

      if (!imported.length) {
        setNotice(`Import selesai tanpa profil baru. ${skipped} baris dilewati karena tidak valid atau terdeteksi duplikat.`);
        return;
      }
      setPeople((items) => [...imported, ...items]);
      setPlacementHistory((items) => [
        ...imported.map((person) => ({
          id: makeId("DEMO-HIS"),
          personId: person.id,
          personName: person.name,
          fromUnit: null,
          fromSection: null,
          toUnit: person.unit,
          toSection: person.section,
          changedAt: new Date().toISOString(),
          changedBy: "Administrator demo",
          reason: "Penempatan awal melalui impor CSV",
        })),
        ...items,
      ]);
      setSelectedPersonId(imported[0].id);
      setSelectedPersonTab("riwayat");
      setSearch("");
      setStatus("Semua status");
      setUnitFilter("Semua biro");
      setSectionFilter("Semua bagian");
      setRegionFilter("Semua wilayah");
      setPage(1);
      setNotice(`Import selesai: ${imported.length} profil ditambahkan, ${skipped} baris dilewati. Data tetap lokal di browser.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "File CSV tidak dapat diproses.");
    } finally {
      input.value = "";
    }
  }

  function savePerson(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const current = people.find((person) => person.id === editingPersonId);
    const selectedBureau = bureaus.find((bureau) => bureau.name === personUnit);
    if (!selectedBureau || !selectedBureau.sections.includes(personSection)) {
      setNotice("Penempatan tidak valid. Pilih biro dan bagian yang masih tercatat pada struktur organisasi.");
      return;
    }
    const item: DemoPerson = {
      id: current?.id ?? makeId("DEMO-PER"),
      name: personName.trim(), position: personPosition.trim(), unit: personUnit,
      section: personSection, status: personStatus, region: personRegion,
      email: personEmail.trim(), phone: personPhone.trim(),
      joinedAt: current?.joinedAt ?? new Date().toISOString(),
    };
    const placementChanged = !current || current.unit !== item.unit || current.section !== item.section;
    if (placementChanged) {
      setPlacementHistory((items) => [{
        id: makeId("DEMO-HIS"),
        personId: item.id,
        personName: item.name,
        fromUnit: current?.unit ?? null,
        fromSection: current?.section ?? null,
        toUnit: item.unit,
        toSection: item.section,
        changedAt: new Date().toISOString(),
        changedBy: "Administrator demo",
        reason: current ? "Perubahan penempatan unit" : "Penempatan awal personel",
      }, ...items]);
    }
    setPeople((items) => current ? items.map((person) => person.id === current.id ? item : person) : [item, ...items]);
    setSelectedPersonId(item.id);
    setSelectedPersonTab(placementChanged ? "riwayat" : "profil");
    setShowPersonForm(false);
    setNotice(placementChanged
      ? "Profil tersimpan dan riwayat penempatan baru ditambahkan pada data simulasi."
      : editingPersonId ? "Perubahan profil tersimpan pada data simulasi browser ini." : "Personel demo berhasil ditambahkan.");
  }

  function openNewProgram() {
    setEditingProgramId(null); setProgramTitle(""); setProgramType(""); setProgramDate("");
    setProgramPeople("30"); setProgramProgress("0"); setProgramStatus("Direncanakan");
    setShowProgramForm(true); setNotice("");
  }
  function openEditProgram(program: DemoProgram) {
    setEditingProgramId(program.id); setProgramTitle(program.title); setProgramType(program.type);
    setProgramDate(program.date); setProgramPeople(String(program.people)); setProgramProgress(String(program.progress));
    setProgramStatus(program.status); setShowProgramForm(true); setNotice("");
  }
  function saveProgram(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const current = programs.find((program) => program.id === editingProgramId);
    const item: DemoProgram = {
      id: current?.id ?? makeId("DEMO-AC"),
      title: programTitle.trim(), type: programType, date: programDate,
      people: Math.max(0, Number(programPeople) || 0), progress: Math.min(100, Math.max(0, Number(programProgress) || 0)),
      status: programStatus,
    };
    setPrograms((items) => current ? items.map((program) => program.id === current.id ? item : program) : [item, ...items]);
    setSelectedProgramId(item.id); setShowProgramForm(false); setNotice(editingProgramId ? "Program diperbarui pada data simulasi." : "Program demo berhasil ditambahkan.");
  }

  function recordAcademyChange(programId: string, participantName: string, action: string, detail: string) {
    setAcademyHistory((items) => [{
      id: makeId("DEMO-AC-HIS"),
      programId,
      participantName,
      action,
      detail,
      changedAt: new Date().toISOString(),
    }, ...items].slice(0, 120));
  }

  function enrollAcademyParticipant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedProgram) {
      setNotice("Pilih program Academy sebelum mendaftarkan peserta.");
      return;
    }
    if (selectedProgram.status === "Selesai") {
      setNotice("Program berstatus Selesai tidak menerima pendaftaran baru.");
      return;
    }
    const person = people.find((item) => item.id === academyParticipantId);
    if (!person || person.status !== "Aktif") {
      setNotice("Pilih profil personel berstatus Aktif.");
      return;
    }
    if (academyEnrollments.some((item) => item.programId === selectedProgram.id && item.personId === person.id)) {
      setNotice("Personel tersebut sudah terdaftar pada program ini.");
      return;
    }
    const currentCount = academyEnrollments.filter((item) => item.programId === selectedProgram.id).length;
    if (currentCount >= selectedProgram.people) {
      setNotice("Kapasitas program sudah terpenuhi. Ubah kapasitas pada detail program bila memang disetujui.");
      return;
    }
    const item: DemoAcademyEnrollment = {
      id: makeId("DEMO-AC-PES"),
      programId: selectedProgram.id,
      personId: person.id,
      personName: person.name,
      personUnit: person.unit,
      personRegion: person.region,
      enrolledAt: new Date().toISOString(),
      attendance: "Belum direkap",
      score: null,
      evaluationNote: "",
      result: "Belum dinilai",
      certificateStatus: "Belum memenuhi",
      certificateCode: null,
    };
    setAcademyEnrollments((items) => [item, ...items]);
    setAcademyParticipantId("");
    recordAcademyChange(selectedProgram.id, person.name, "Peserta didaftarkan", "Unit: " + person.unit + " · Wilayah: " + person.region);
    setNotice(person.name + " berhasil didaftarkan pada " + selectedProgram.title + " (simulasi).");
  }

  function updateAcademyAttendance(enrollmentId: string, attendance: AcademyAttendance) {
    const current = academyEnrollments.find((item) => item.id === enrollmentId);
    if (!current || current.attendance === attendance) return;
    setAcademyEnrollments((items) => items.map((item) => item.id === enrollmentId ? {
      ...item,
      attendance,
      score: null,
      evaluationNote: "",
      result: "Belum dinilai",
      certificateStatus: "Belum memenuhi",
      certificateCode: null,
    } : item));
    recordAcademyChange(current.programId, current.personName, "Kehadiran diperbarui", current.attendance + " → " + attendance + " · evaluasi perlu diisi ulang bila sebelumnya ada.");
    setNotice("Kehadiran " + current.personName + " diperbarui. Perubahan kehadiran mengosongkan evaluasi sebelumnya.");
  }

  function saveAcademyEvaluation(event: FormEvent<HTMLFormElement>, enrollment: DemoAcademyEnrollment) {
    event.preventDefault();
    if (enrollment.attendance !== "Hadir") {
      setNotice("Nilai hanya dapat dicatat setelah kehadiran berstatus Hadir.");
      return;
    }
    const form = new FormData(event.currentTarget);
    const rawScore = String(form.get("score") ?? "").trim();
    const score = Number(rawScore);
    const note = String(form.get("note") ?? "").trim();
    if (!rawScore || !Number.isInteger(score) || score < 0 || score > 100) {
      setNotice("Nilai evaluasi harus berupa bilangan bulat 0–100.");
      return;
    }
    const passed = score >= academyPassingScore;
    const result: AcademyResult = passed ? "Lulus" : "Tidak lulus";
    setAcademyEnrollments((items) => items.map((item) => item.id === enrollment.id ? {
      ...item,
      score,
      evaluationNote: note,
      result,
      certificateStatus: passed ? "Siap dicatat (simulasi)" : "Belum memenuhi",
      certificateCode: null,
    } : item));
    recordAcademyChange(enrollment.programId, enrollment.personName, "Evaluasi disimpan", "Nilai " + score + "/100 · " + result + (note ? " · " + note : ""));
    setNotice("Evaluasi " + enrollment.personName + " tersimpan. Ambang kelulusan simulasi: " + academyPassingScore + ".");
  }

  function recordAcademyCertificate(enrollment: DemoAcademyEnrollment) {
    if (enrollment.attendance !== "Hadir" || enrollment.score === null || enrollment.score < academyPassingScore || enrollment.result !== "Lulus") {
      setNotice("Pencatatan sertifikat simulasi hanya tersedia setelah hadir dan lulus evaluasi.");
      return;
    }
    if (enrollment.certificateStatus === "Dicatat (simulasi)") return;
    const code = makeId("DEMO-CERT");
    setAcademyEnrollments((items) => items.map((item) => item.id === enrollment.id ? {
      ...item,
      certificateStatus: "Dicatat (simulasi)",
      certificateCode: code,
    } : item));
    recordAcademyChange(enrollment.programId, enrollment.personName, "Sertifikat simulasi dicatat", "Nomor referensi: " + code + " · bukan sertifikat resmi.");
    setNotice("Status sertifikat simulasi dicatat. Tidak ada dokumen sertifikat resmi yang diterbitkan.");
  }

  function exportAcademyParticipants() {
    if (!selectedProgram) return;
    const rows = selectedProgramEnrollments.map((item) => [
      item.id, selectedProgram.title, item.personId, item.personName, item.personUnit, item.personRegion,
      item.enrolledAt, item.attendance, item.score ?? "", item.result, item.certificateStatus, item.certificateCode ?? "",
    ]);
    downloadCsv("bsnpg-academy-peserta-simulasi.csv", [[
      "ID Pendaftaran", "Program", "ID Personel", "Nama", "Unit", "Wilayah", "Tanggal Daftar",
      "Kehadiran", "Nilai", "Hasil", "Status Sertifikat Simulasi", "Referensi Sertifikat",
    ], ...rows]);
    setNotice("Daftar peserta program diekspor dalam CSV simulasi.");
  }

  function openNewUnit(kind: EditableUnit["kind"] = "Bagian", parent = bureaus[0]?.name ?? "") {
    setUnitFormError("");
    setEditingUnit(null);
    setUnitType(kind);
    setUnitParent(parent);
    setUnitName("");
    setShowUnitForm(true);
    setNotice("");
  }

  function openEditUnit(kind: EditableUnit["kind"], name: string, parent = "") {
    setUnitFormError("");
    setEditingUnit({ kind, name, parent });
    setUnitType(kind);
    setUnitParent(parent);
    setUnitName(name);
    setShowUnitForm(true);
    setNotice("");
  }

  function recordOrganizationChange(action: string, unitKind: string, unitName: string, previousName: string | null, parent: string, detail: string) {
    setOrganizationHistory((items) => [{
      id: makeId("DEMO-ORG"),
      action,
      unitKind,
      unitName,
      previousName,
      parent,
      changedAt: new Date().toISOString(),
      changedBy: "Administrator demo",
      detail,
    }, ...items]);
  }

  function assignBureauHead(personId: string) {
    if (!selectedBureau || selectedBureauIndex === null) return;
    const person = people.find((item) => item.id === personId);
    setBureaus((items) => items.map((bureau, index) => index === selectedBureauIndex
      ? { ...bureau, headPersonId: personId || null }
      : bureau));
    recordOrganizationChange(
      "Penanggung jawab diperbarui",
      "Biro",
      selectedBureau.name,
      null,
      "BSNPG DKI Jakarta",
      person ? "Penanggung jawab simulasi: " + person.name : "Penanggung jawab dikosongkan."
    );
    setNotice(person
      ? "Penanggung jawab simulasi untuk " + selectedBureau.name + " ditetapkan kepada " + person.name + "."
      : "Penanggung jawab simulasi untuk " + selectedBureau.name + " dikosongkan.");
  }

  function assignLeadership(position: string, personId: string) {
    const person = people.find((item) => item.id === personId);
    setLeadershipAssignments((items) => personId
      ? [...items.filter((item) => item.position !== position), { position, personId }]
      : items.filter((item) => item.position !== position));
    recordOrganizationChange(
      "Penugasan posisi pimpinan simulasi",
      "Posisi pimpinan",
      position,
      null,
      "BSNPG DKI Jakarta",
      person ? "Nama pada simulasi: " + person.name : "Penugasan posisi dikosongkan."
    );
    setNotice(person
      ? position + " dihubungkan dengan " + person.name + " pada struktur simulasi."
      : "Penugasan " + position + " pada simulasi dikosongkan.");
  }

  function saveUnit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setUnitFormError("");
    const name = unitName.trim();
    const kind = unitType as EditableUnit["kind"];
    const oldUnit = editingUnit;
    if (!name) {
      setUnitFormError("Nama unit wajib diisi.");
      return;
    }

    const duplicateBureau = kind === "Biro" && bureaus.some((bureau) =>
      bureau.name.toLocaleLowerCase("id-ID") === name.toLocaleLowerCase("id-ID") &&
      !(oldUnit?.kind === "Biro" && oldUnit.name === bureau.name)
    );
    const targetBureauIndex = bureaus.findIndex((bureau) => bureau.name === (kind === "Bagian" ? unitParent : oldUnit?.parent));
    const duplicateSection = kind === "Bagian" && bureaus.some((bureau) =>
      bureau.name === unitParent && bureau.sections.some((section) =>
        section.toLocaleLowerCase("id-ID") === name.toLocaleLowerCase("id-ID") &&
        !(oldUnit?.kind === "Bagian" && oldUnit.parent === bureau.name && oldUnit.name === section)
      )
    );
    const duplicateSupportUnit = kind === "Unit pendukung" && supportUnits.some((unit) =>
      unit.toLocaleLowerCase("id-ID") === name.toLocaleLowerCase("id-ID") &&
      !(oldUnit?.kind === "Unit pendukung" && oldUnit.name === unit)
    );

    if ((kind === "Biro" && duplicateBureau) || (kind === "Bagian" && duplicateSection) || (kind === "Unit pendukung" && duplicateSupportUnit)) {
      setUnitFormError("Nama unit sudah digunakan pada tingkat tersebut. Gunakan nama yang berbeda.");
      return;
    }
    if (kind === "Bagian" && targetBureauIndex < 0) {
      setUnitFormError("Pilih biro induk yang tersedia sebelum menyimpan bagian.");
      return;
    }

    if (oldUnit) {
      if (oldUnit.kind === "Biro") {
        const index = bureaus.findIndex((bureau) => bureau.name === oldUnit.name);
        if (index < 0) return;
        setBureaus((items) => items.map((bureau) => bureau.name === oldUnit.name ? { ...bureau, name } : bureau));
        const impactedPeople = people.filter((person) => person.unit === oldUnit.name);
        setPeople((items) => items.map((person) => person.unit === oldUnit.name ? { ...person, unit: name } : person));
        if (impactedPeople.length) {
          setPlacementHistory((items) => [
            ...impactedPeople.map((person) => ({
              id: makeId("DEMO-HIS"), personId: person.id, personName: person.name,
              fromUnit: oldUnit.name, fromSection: person.section, toUnit: name, toSection: person.section,
              changedAt: new Date().toISOString(), changedBy: "Administrator demo",
              reason: "Penyesuaian nama biro mengikuti perubahan struktur simulasi",
            })),
            ...items,
          ]);
        }
        recordOrganizationChange("Ubah nama", "Biro", name, oldUnit.name, "BSNPG DKI Jakarta", impactedPeople.length + " profil ikut diperbarui.");
        setSelectedBureauIndex(index);
      } else if (oldUnit.kind === "Bagian") {
        const oldIndex = bureaus.findIndex((bureau) => bureau.name === oldUnit.parent);
        setBureaus((items) => items.map((bureau) => {
          const withoutOld = bureau.name === oldUnit.parent
            ? bureau.sections.filter((section) => section !== oldUnit.name)
            : bureau.sections;
          return bureau.name === unitParent ? { ...bureau, sections: [...withoutOld, name] } : { ...bureau, sections: withoutOld };
        }));
        const impactedPeople = people.filter((person) => person.unit === oldUnit.parent && person.section === oldUnit.name);
        setPeople((items) => items.map((person) =>
          person.unit === oldUnit.parent && person.section === oldUnit.name
            ? { ...person, unit: unitParent, section: name }
            : person
        ));
        if (impactedPeople.length) {
          setPlacementHistory((items) => [
            ...impactedPeople.map((person) => ({
              id: makeId("DEMO-HIS"), personId: person.id, personName: person.name,
              fromUnit: oldUnit.parent, fromSection: oldUnit.name, toUnit: unitParent, toSection: name,
              changedAt: new Date().toISOString(), changedBy: "Administrator demo",
              reason: oldUnit.parent === unitParent ? "Perubahan nama bagian" : "Pemindahan bagian ke biro induk lain",
            })),
            ...items,
          ]);
        }
        recordOrganizationChange(
          oldUnit.parent === unitParent ? "Ubah nama" : "Pindah bagian",
          "Bagian", name, oldUnit.name, unitParent,
          oldUnit.parent === unitParent ? impactedPeople.length + " profil ikut diperbarui." : "Dari " + oldUnit.parent + " ke " + unitParent + "; " + impactedPeople.length + " profil ikut diperbarui."
        );
        setSelectedBureauIndex(targetBureauIndex >= 0 ? targetBureauIndex : oldIndex);
      } else {
        setSupportUnits((items) => items.map((unit) => unit === oldUnit.name ? name : unit));
        recordOrganizationChange("Ubah nama", "Unit pendukung", name, oldUnit.name, "Di luar biro", "Nama unit pendukung diperbarui.");
      }
      setNotice("Perubahan unit tersimpan pada struktur simulasi lokal.");
    } else {
      if (kind === "Biro") {
        setBureaus((items) => [...items, { name, sections: [], headPersonId: null }]);
        setSelectedBureauIndex(bureaus.length);
        recordOrganizationChange("Tambah", "Biro", name, null, "BSNPG DKI Jakarta", "Biro ditambahkan dalam konfigurasi simulasi.");
      } else if (kind === "Bagian") {
        setBureaus((items) => items.map((bureau, index) => index === targetBureauIndex ? { ...bureau, sections: [...bureau.sections, name] } : bureau));
        setSelectedBureauIndex(targetBureauIndex);
        recordOrganizationChange("Tambah", "Bagian", name, null, unitParent, "Bagian ditambahkan dalam konfigurasi simulasi.");
      } else {
        setSupportUnits((items) => [...items, name]);
        recordOrganizationChange("Tambah", "Unit pendukung", name, null, "Di luar biro", "Unit pendukung ditambahkan dalam konfigurasi simulasi.");
      }
      setNotice("Unit organisasi ditambahkan ke struktur simulasi lokal.");
    }

    setUnitName("");
    setEditingUnit(null);
    setShowUnitForm(false);
  }

  function deleteUnit(kind: EditableUnit["kind"], name: string, parent = "") {
    if (kind === "Biro") {
      const bureau = bureaus.find((item) => item.name === name);
      const assignedCount = people.filter((person) => person.unit === name).length;
      if (bureau && (bureau.sections.length > 0 || assignedCount > 0)) {
        setNotice("Biro belum dapat dihapus. Pindahkan atau hapus seluruh bagian dan personel yang masih terhubung terlebih dahulu.");
        return;
      }
    }
    if (kind === "Bagian" && people.some((person) => person.unit === parent && person.section === name)) {
      setNotice("Bagian belum dapat dihapus karena masih memiliki personel. Pindahkan personel terlebih dahulu.");
      return;
    }
    if (kind === "Unit pendukung" && people.some((person) => person.unit === name)) {
      setNotice("Unit pendukung belum dapat dihapus karena masih memiliki personel.");
      return;
    }
    if (!window.confirm(`Hapus ${kind.toLocaleLowerCase("id-ID")} "${name}" dari struktur simulasi lokal?`)) return;

    if (kind === "Biro") {
      const index = bureaus.findIndex((bureau) => bureau.name === name);
      recordOrganizationChange("Hapus", "Biro", name, null, "BSNPG DKI Jakarta", "Biro dihapus dari konfigurasi simulasi.");
      setBureaus((items) => items.filter((bureau) => bureau.name !== name));
      setSelectedBureauIndex(bureaus.length > 1 ? Math.max(0, Math.min(index, bureaus.length - 2)) : null);
    } else if (kind === "Bagian") {
      recordOrganizationChange("Hapus", "Bagian", name, null, parent, "Bagian dihapus dari konfigurasi simulasi.");
      setBureaus((items) => items.map((bureau) => bureau.name === parent ? { ...bureau, sections: bureau.sections.filter((section) => section !== name) } : bureau));
    } else {
      recordOrganizationChange("Hapus", "Unit pendukung", name, null, "Di luar biro", "Unit pendukung dihapus dari konfigurasi simulasi.");
      setSupportUnits((items) => items.filter((unit) => unit !== name));
    }
    setNotice(`${kind} "${name}" dihapus dari struktur simulasi lokal.`);
  }

  const copy = moduleCopy[module];

  const personSteps: InputFlowStep[] = [
    { label: "Identitas", title: "Identitas personel", description: "Isi identitas utama dan kontak. Gunakan alamat kontak contoh selama tahap simulasi.", content: <FormGrid>
      <InputField label="Nama lengkap" value={personName} onChange={setPersonName} required placeholder="Nama sesuai identitas"/>
      <InputField label="Jabatan" value={personPosition} onChange={setPersonPosition} required placeholder="Contoh: Staf Verifikasi"/>
      <InputField label="Email" value={personEmail} onChange={setPersonEmail} type="email" placeholder="nama@example.test" help="Opsional untuk dataset latihan."/>
      <InputField label="Nomor telepon" value={personPhone} onChange={setPersonPhone} placeholder="08xxxxxxxxxx"/>
    </FormGrid> },
    { label: "Penempatan", title: "Unit dan status", description: "Tentukan tempat personel berada agar direktori dan struktur organisasi tetap konsisten.", content: <FormGrid>
      <InputSelect label="Biro" value={personUnit} onChange={(value) => { setPersonUnit(value); setPersonSection(bureaus.find((bureau) => bureau.name === value)?.sections[0] ?? ""); }} options={bureaus.map((bureau) => bureau.name)} required/>
      <InputSelect label="Bagian" value={personSection} onChange={setPersonSection} options={bureaus.find((bureau) => bureau.name === personUnit)?.sections ?? []} required/>
      <InputSelect label="Wilayah" value={personRegion} onChange={setPersonRegion} options={regions} required/>
      <InputSelect label="Status awal" value={personStatus} onChange={(value) => setPersonStatus(value as PersonStatus)} options={personStatuses}/>
    </FormGrid> },
    { label: "Periksa", title: "Periksa sebelum simpan", description: "Pastikan nama, penempatan, dan kontak sudah benar. Data masih simulasi lokal.", content: <ReviewRows rows={[
      ["Nama", personName], ["Jabatan", personPosition], ["Email", personEmail || "—"], ["Telepon", personPhone || "—"],
      ["Biro", personUnit], ["Bagian", personSection], ["Wilayah", personRegion], ["Status", personStatus],
    ]}/> },
  ];

  const programSteps: InputFlowStep[] = [
    { label: "Program", title: "Identitas program", description: "Tuliskan nama dan jenis kegiatan pembelajaran.", content: <FormGrid>
      <InputField label="Nama program" value={programTitle} onChange={setProgramTitle} required placeholder="Contoh: Orientasi Sistem Operasi Saksi"/>
      <InputSelect label="Jenis program" value={programType} onChange={setProgramType} options={programTypes} required/>
      <InputSelect label="Status program" value={programStatus} onChange={setProgramStatus} options={programStatuses}/>
    </FormGrid> },
    { label: "Jadwal", title: "Jadwal dan kapasitas", description: "Masukkan tanggal pelaksanaan serta jumlah peserta yang direncanakan.", content: <FormGrid>
      <InputField label="Tanggal pelaksanaan" value={programDate} onChange={setProgramDate} type="date" required/>
      <InputField label="Kapasitas peserta" value={programPeople} onChange={setProgramPeople} type="number" min="1" required/>
      <InputField label="Progres (%)" value={programProgress} onChange={setProgramProgress} type="number" min="0" max="100" required help="Gunakan 0 untuk program yang belum dimulai."/>
    </FormGrid> },
    { label: "Periksa", title: "Periksa program", description: "Periksa jadwal dan kapasitas sebelum menambahkan program ke katalog demo.", content: <ReviewRows rows={[
      ["Program", programTitle], ["Jenis", programType], ["Tanggal", programDate], ["Kapasitas", programPeople + " peserta"], ["Progres", programProgress + "%"], ["Status", programStatus],
    ]}/> },
  ];

  const unitSteps: InputFlowStep[] = [
    {
      label: "Struktur",
      title: "Jenis unit dan induk",
      description: "Tentukan tingkat unit. Bagian harus ditempatkan di bawah biro induk.",
      content: <FormGrid>
        {editingUnit ? (
          <p className="col-span-full rounded-lg bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600">
            Jenis unit: <strong>{unitType}</strong>. Saat mengubah struktur, tingkat unit tetap dipertahankan.
          </p>
        ) : (
          <InputSelect
            label="Jenis unit"
            value={unitType}
            onChange={setUnitType}
            options={["Biro", "Bagian", "Unit pendukung"]}
            required
          />
        )}
        {unitType === "Bagian" && (
          <InputSelect
            label="Biro induk"
            value={unitParent}
            onChange={setUnitParent}
            options={bureaus.map((bureau) => bureau.name)}
            required
            help="Pilih biro tempat bagian ini berada."
          />
        )}
        {unitType !== "Bagian" && (
          <p className="col-span-full rounded-lg bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600">
            {unitType === "Biro"
              ? "Biro berada pada tingkat utama organisasi."
              : "Unit pendukung dicatat sebagai unit tersendiri, di luar struktur biro dan bagian."}
          </p>
        )}
      </FormGrid>,
    },
    {
      label: "Nama unit",
      title: "Nama unit organisasi",
      description: "Gunakan nomenklatur yang sedang diuji. Nama unit dapat ditinjau kembali sebelum disimpan.",
      content: (
        <InputField
          label={unitType === "Biro" ? "Nama biro" : unitType === "Bagian" ? "Nama bagian" : "Nama unit pendukung"}
          value={unitName}
          onChange={setUnitName}
          required
          placeholder={unitType === "Bagian" ? "Contoh: Bagian Administrasi" : unitType === "Biro" ? "Contoh: Biro Organisasi" : "Contoh: Unit Pendukung"}
          help="Maksimal gunakan satu nama unit yang jelas dan tidak kosong."
        />
      ),
    },
    {
      label: "Periksa",
      title: "Periksa struktur",
      description: "Unit akan ditambahkan hanya pada konfigurasi simulasi di browser ini.",
      content: (
        <>
          <ReviewRows rows={[
            ["Jenis", unitType],
            ["Nama", unitName],
            ["Induk", unitType === "Bagian" ? unitParent : unitType === "Biro" ? "Tingkat biro" : "Di luar biro"],
          ]} />
          {unitFormError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">{unitFormError}</p>}
        </>
      ),
    },
  ];

  const demoCollectionsReady = peopleReady && programsReady && academyEnrollmentsReady &&
    academyHistoryReady && activitiesReady && reportsReady && documentsReady && bureausReady &&
    supportUnitsReady && placementHistoryReady && organizationHistoryReady && leadershipAssignmentsReady;

  if (!demoCollectionsReady) {
    return <div className="cc-loading" role="status"><span className="cc-loading-dot" />Memuat data simulasi dari browser…</div>;
  }

  return (
    <div className="demo-workspace-root">
      <header className="demo-workspace-header">
        <div><span className="demo-workspace-eyebrow">{copy.eyebrow} · DATASET {demoSeedVersion}</span><h1>{copy.title}</h1><p>{copy.description}</p></div>
        <div className="demo-workspace-header-actions">
          {module === "personel" && <button type="button" className="input-flow-launch" onClick={openNewPerson}>＋ Tambah personel</button>}
          {module === "organisasi" && <button type="button" className="input-flow-launch" onClick={() => openNewUnit("Bagian")}>＋ Tambah unit</button>}
          {module === "academy" && <button type="button" className="input-flow-launch" onClick={openNewProgram}>＋ Tambah program</button>}
          <span className="demo-workspace-header-mark">BSNPG <b>ONE</b></span>
        </div>
      </header>
      <div className="demo-workspace-notice" role="status"><strong>MODE SIMULASI · DATA CONTOH</strong><span>Tambah, ubah, dan struktur yang Anda buat tersimpan lokal di browser ini. Database organisasi belum digunakan.</span></div>
      {notice && <div className="input-flow-success" role="status">{notice}</div>}

      {module === "personel" && <>
        <section className="demo-workspace-stats">
          <Stat label="Seluruh profil" value={String(people.length)} detail="Direktori simulasi"/>
          <Stat label="Aktif" value={String(activePeople)} detail="Status pada dataset"/>
          <Stat label="Perlu verifikasi" value={String(reviewPeople)} detail="Pemeriksaan administratif"/>
          <Stat label="Cuti / nonaktif" value={String(inactivePeople)} detail="Status lainnya"/>
        </section>
        <div className="demo-workspace-split">
          <WorkspacePanel title="DAFTAR PERSONEL">
            <div className="demo-workspace-toolbar demo-personnel-toolbar">
              <input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Cari nama, ID, jabatan, bagian, wilayah…" aria-label="Cari personel"/>
              <select value={unitFilter} onChange={(event) => { setUnitFilter(event.target.value); setSectionFilter("Semua bagian"); setPage(1); }} aria-label="Filter biro personel">
                <option>Semua biro</option>{bureaus.map((bureau) => <option key={bureau.name}>{bureau.name}</option>)}
              </select>
              <select value={sectionFilter} onChange={(event) => { setSectionFilter(event.target.value); setPage(1); }} aria-label="Filter bagian personel">
                <option>Semua bagian</option>{sectionOptions.map((section) => <option key={section}>{section}</option>)}
              </select>
              <select value={regionFilter} onChange={(event) => { setRegionFilter(event.target.value); setPage(1); }} aria-label="Filter wilayah personel">
                <option>Semua wilayah</option>{regions.map((region) => <option key={region}>{region}</option>)}
              </select>
              <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Filter status personel">
                <option>Semua status</option>{personStatuses.map((value) => <option key={value}>{value}</option>)}
              </select>
              <div className="demo-personnel-tools">
                <button type="button" onClick={downloadPeopleTemplate}>Template CSV</button>
                <button type="button" onClick={() => importInputRef.current?.click()}>Import CSV</button>
                <button type="button" onClick={exportPeople}>Export hasil</button>
                <input ref={importInputRef} type="file" accept=".csv,text/csv" className="sr-only" aria-label="Pilih file CSV personel" onChange={(event) => void importPeople(event)}/>
              </div>
              {(search || status !== "Semua status" || unitFilter !== "Semua biro" || sectionFilter !== "Semua bagian" || regionFilter !== "Semua wilayah") &&
                <button type="button" onClick={() => { setSearch(""); setStatus("Semua status"); setUnitFilter("Semua biro"); setSectionFilter("Semua bagian"); setRegionFilter("Semua wilayah"); setPage(1); }}>Reset filter</button>}
            </div>
            <div className="demo-personnel-list">
              {visiblePeople.map((person) => <button type="button" key={person.id} onClick={() => { setSelectedPersonId(person.id); setSelectedPersonTab("profil"); }} className={"demo-personnel-row" + (selectedPerson?.id === person.id ? " is-selected" : "")}>
                <span className="demo-personnel-avatar">{person.name.split(" ").slice(0,2).map((part) => part[0]).join("").toUpperCase()}</span>
                <span className="demo-personnel-main"><strong>{person.name}</strong><small>{person.position} · {person.unit}</small></span>
                <StatusPill value={person.status}/><span className="demo-row-chevron">›</span>
              </button>)}
              {visiblePeople.length === 0 && <div className="demo-workspace-empty">Tidak ada profil yang cocok dengan filter.</div>}
            </div>
            <div className="demo-workspace-pagination"><span>{peopleFiltered.length ? (page-1)*pageSize+1 : 0}–{Math.min(page*pageSize,peopleFiltered.length)} dari {peopleFiltered.length} profil</span><div><button type="button" disabled={page<=1} onClick={() => setPage((v) => Math.max(1,v-1))}>‹</button><strong>{page}/{pageCount}</strong><button type="button" disabled={page>=pageCount} onClick={() => setPage((v) => Math.min(pageCount,v+1))}>›</button></div></div>
          </WorkspacePanel>
          <WorkspacePanel title="PROFIL PERSONEL TERPILIH">
            {selectedPerson ? <div className="demo-record-context">
              <div className="demo-profile-heading"><span className="demo-personnel-avatar is-large">{selectedPerson.name.split(" ").slice(0,2).map((part) => part[0]).join("").toUpperCase()}</span><div><h2>{selectedPerson.name}</h2><p>{selectedPerson.position}</p></div></div>
              <StatusPill value={selectedPerson.status}/>
              <div className="demo-detail-tabs" role="tablist" aria-label="Detail personel">
                <button type="button" role="tab" aria-selected={selectedPersonTab === "profil"} onClick={() => setSelectedPersonTab("profil")}>Profil & penempatan</button>
                <button type="button" role="tab" aria-selected={selectedPersonTab === "riwayat"} onClick={() => setSelectedPersonTab("riwayat")}>Riwayat penempatan ({selectedPersonHistory.length})</button>
              </div>
              {selectedPersonTab === "profil" ? <>
                <dl className="demo-record-fields">
                  <div><dt>ID Personel</dt><dd>{selectedPerson.id}</dd></div><div><dt>Biro</dt><dd>{selectedPerson.unit}</dd></div><div><dt>Bagian</dt><dd>{selectedPerson.section}</dd></div><div><dt>Wilayah</dt><dd>{selectedPerson.region}</dd></div><div><dt>Email</dt><dd>{selectedPerson.email || "—"}</dd></div><div><dt>Kontak</dt><dd>{selectedPerson.phone || "—"}</dd></div><div><dt>Tanggal bergabung</dt><dd>{new Date(selectedPerson.joinedAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" })}</dd></div>
                </dl>
                <div className="demo-personnel-profile-actions">
                  <button type="button" className="input-flow-inline-action" onClick={() => openEditPerson(selectedPerson)}>Ubah profil / penempatan</button>
                  <button type="button" className={"input-flow-inline-action" + (selectedPerson.status === "Nonaktif" ? "" : " is-danger")} onClick={() => togglePersonStatus(selectedPerson)}>{selectedPerson.status === "Nonaktif" ? "Aktifkan kembali" : "Nonaktifkan profil"}</button>
                </div>
                <div className="demo-context-links"><Link href="/organisasi">Lihat struktur organisasi ↗</Link><Link href="/academy">Buka Academy ↗</Link></div>
                <p className="demo-context-disclaimer">Penonaktifan mempertahankan identitas dan riwayat penempatan; profil tidak dihapus permanen.</p>
              </> : <>
                <div className="demo-history-list">
                  {selectedPersonHistory.map((item) => <article key={item.id}>
                    <span className="demo-history-dot"/>
                    <div><strong>{item.reason}</strong><small>{new Date(item.changedAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" })} · {item.changedBy}</small>
                      <p>{item.fromUnit ? item.fromUnit + " / " + (item.fromSection || "—") : "Belum ditempatkan"} <span aria-hidden="true">→</span> {item.toUnit} / {item.toSection}</p>
                    </div>
                  </article>)}
                  {selectedPersonHistory.length === 0 && <div className="demo-workspace-empty">Belum ada riwayat penempatan yang dicatat untuk profil ini.</div>}
                </div>
                <p className="demo-context-disclaimer">Riwayat di atas merupakan catatan perubahan pada data simulasi lokal, bukan surat keputusan atau pengesahan penempatan.</p>
              </>}
            </div> : <div className="demo-workspace-empty">Pilih profil dari daftar untuk melihat konteks.</div>}
          </WorkspacePanel>
        </div>
      </>}

      {module === "organisasi" && <>
        <section className="demo-workspace-stats"><Stat label="Biro" value={String(bureaus.length)} detail="Konfigurasi simulasi"/><Stat label="Bagian" value={String(sectionCount)} detail="Unit turunan"/><Stat label="Personel contoh" value={String(people.length)} detail="Distribusi sintetis"/><Stat label="Unit pendukung" value={String(supportUnits.length)} detail="Konfigurasi simulasi"/></section>
        <WorkspacePanel title="POSISI PIMPINAN YANG SUDAH TERDAFTAR">
          <div className="demo-leadership-grid">
            {coreLeadershipPositions.map((position) => {
              const selected = leadershipAssignments.find((item) => item.position === position)?.personId ?? "";
              return <label key={position}><span>{position}</span><select aria-label={`Penugasan ${position}`} value={selected} onChange={(event) => assignLeadership(position, event.target.value)}>
                <option value="">Belum ditetapkan pada simulasi</option>
                {people.filter((person) => person.status === "Aktif").map((person) => <option key={person.id} value={person.id}>{person.name} · {person.position}</option>)}
              </select></label>;
            })}
          </div>
          <p className="demo-context-disclaimer">Nama yang dipilih hanya penempatan contoh untuk menguji hubungan data. Ini bukan daftar pejabat atau penetapan pimpinan resmi.</p>
        </WorkspacePanel>
        <div className="demo-workspace-split">
          <WorkspacePanel title="HIERARKI ORGANISASI"><div className="demo-bureau-list">
            {bureaus.map((bureau,index) => { const count=people.filter((person) => person.unit===bureau.name).length; const head=people.find((person) => person.id===bureau.headPersonId); return <button type="button" key={bureau.name} onClick={() => setSelectedBureauIndex(index)} className={"demo-bureau-row"+(selectedBureauIndex===index?" is-selected":"")}><span className="demo-bureau-index">{String(index+1).padStart(2,"0")}</span><span className="demo-bureau-main"><strong>{bureau.name}</strong><small>{bureau.sections.length} bagian · {count} profil · Penanggung jawab: {head?.name ?? "Belum ditetapkan"}</small></span><span className="demo-bureau-bar"><i style={{width:(count/Math.max(1,people.length)*100)+"%"}}/></span><span className="demo-row-chevron">›</span></button>;})}
            {supportUnits.map((unit,index) => <button type="button" className="demo-bureau-row" key={unit} onClick={() => openEditUnit("Unit pendukung", unit)}><span className="demo-bureau-index">U{index+1}</span><span className="demo-bureau-main"><strong>{unit}</strong><small>Unit pendukung · pilih untuk mengubah</small></span><span className="demo-row-chevron">›</span></button>)}
          </div></WorkspacePanel>
          <WorkspacePanel title="DETAIL UNIT ORGANISASI">{selectedBureau ? <div className="demo-record-context">
            <span className="demo-workspace-eyebrow">BIRO TERPILIH</span>
            <h2 className="demo-context-title">{selectedBureau.name}</h2>
            <div className="demo-context-stat-row"><strong>{selectedBureau.sections.length}</strong><span>bagian dalam unit</span></div>
            <div className="demo-context-stat-row"><strong>{selectedBureauPeople.length}</strong><span>profil personel contoh</span></div>
            <label className="demo-unit-head-field">
              <span>Penanggung jawab biro · simulasi</span>
              <select aria-label={`Penanggung jawab ${selectedBureau.name}`} value={selectedBureau.headPersonId ?? ""} onChange={(event) => assignBureauHead(event.target.value)}>
                <option value="">Belum ditetapkan</option>
                {people.filter((person) => person.status === "Aktif").map((person) => <option key={person.id} value={person.id}>{person.name} · {person.position}</option>)}
              </select>
            </label>
            <div className="demo-unit-actions">
              <button type="button" className="input-flow-inline-action" onClick={() => openEditUnit("Biro", selectedBureau.name)}>Ubah biro</button>
              <button type="button" className="input-flow-inline-action is-danger" onClick={() => deleteUnit("Biro", selectedBureau.name)}>Hapus biro</button>
              <button type="button" className="input-flow-inline-action" onClick={() => openNewUnit("Bagian", selectedBureau.name)}>＋ Tambah bagian</button>
            </div>
            <h3>Bagian</h3>
            <ul className="demo-section-list">{selectedBureau.sections.map((section) => <li key={section}>
              <span className="demo-section-name">{section}</span>
              <strong>{people.filter((person) => person.unit===selectedBureau.name && person.section===section).length}</strong>
              <span className="demo-section-actions"><button type="button" aria-label={`Ubah bagian ${section}`} onClick={() => openEditUnit("Bagian", section, selectedBureau.name)}>Ubah</button><button type="button" aria-label={`Hapus bagian ${section}`} onClick={() => deleteUnit("Bagian", section, selectedBureau.name)}>Hapus</button></span>
            </li>)}</ul>
            <h3>Riwayat perubahan unit</h3>
            <div className="demo-history-list compact">
              {selectedBureauHistory.map((item) => <article key={item.id}>
                <span className="demo-history-dot"/>
                <div><strong>{item.action} · {item.unitKind}</strong><small>{new Date(item.changedAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" })} · {item.changedBy}</small>
                  <p>{item.previousName ? item.previousName + " → " : ""}{item.unitName} · {item.detail}</p>
                </div>
              </article>)}
              {selectedBureauHistory.length === 0 && <div className="demo-workspace-empty">Belum ada perubahan struktur yang dicatat untuk biro ini.</div>}
            </div>
            <section className="demo-unit-context mt-6 border-t border-slate-200 pt-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="!mt-0">Konteks kerja unit</h3>
                  <p className="mt-1 text-xs leading-5 text-slate-500">Kegiatan ditampilkan berdasarkan unit pemilik. Laporan dan dokumen ditautkan melalui kegiatan atau unit pemilik. Kepesertaan Academy dihitung dari personel biro.</p>
                </div>
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-amber-800">Data simulasi lokal</span>
              </div>
              <div className="mt-4 grid gap-3 xl:grid-cols-2">
                <section className="rounded-lg border border-slate-200 bg-white p-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-slate-800">Kegiatan dan tugas</h4>
                    <Link href="/kegiatan" className="text-xs font-semibold text-[#8a6800] hover:underline">Buka kegiatan</Link>
                  </div>
                  {!activitiesReady ? <p className="mt-3 text-xs text-slate-500">Memuat data kegiatan…</p> : selectedBureauActivities.length ? (
                    <div className="mt-3 space-y-2">
                      {selectedBureauActivities.slice(0, 5).map((activity) => (
                        <article key={activity.id} className="rounded-md bg-slate-50 p-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <strong className="text-sm text-slate-800">{activity.title}</strong>
                            <StatusPill value={activity.status}/>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-500">{activity.category} · {formatDemoDate(activity.date)}</p>
                          <p className="mt-1 text-xs text-slate-600">Penanggung jawab: {activity.responsible || "Belum ditetapkan"}</p>
                        </article>
                      ))}
                    </div>
                  ) : <p className="mt-3 rounded-md bg-slate-50 p-3 text-xs leading-5 text-slate-500">Belum ada kegiatan dengan biro ini sebagai unit pemilik. Tetapkan unit pemilik saat membuat kegiatan agar pekerjaan muncul di sini.</p>}
                </section>
                <section className="rounded-lg border border-slate-200 bg-white p-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-slate-800">Pengembangan kapasitas · Academy</h4>
                    <Link href="/academy" className="text-xs font-semibold text-[#8a6800] hover:underline">Buka Academy</Link>
                  </div>
                  {!programsReady || !academyEnrollmentsReady ? <p className="mt-3 text-xs text-slate-500">Memuat data Academy…</p> : selectedBureauAcademyPrograms.length ? (
                    <div className="mt-3 space-y-2">
                      {selectedBureauAcademyPrograms.slice(0, 5).map(({ program, enrollments }) => (
                        <article key={program.id} className="rounded-md bg-slate-50 p-3">
                          <strong className="text-sm text-slate-800">{program.title}</strong>
                          <p className="mt-1 text-[11px] text-slate-500">{formatDemoDate(program.date)} · {program.status}</p>
                          <p className="mt-1 text-xs text-slate-600">{enrollments.length} personel biro · {enrollments.filter((item) => item.attendance === "Hadir").length} hadir · {enrollments.filter((item) => item.result === "Lulus").length} lulus</p>
                        </article>
                      ))}
                    </div>
                  ) : <p className="mt-3 rounded-md bg-slate-50 p-3 text-xs leading-5 text-slate-500">Belum ada personel biro ini yang tercatat mengikuti program Academy.</p>}
                  <p className="mt-2 text-[10px] leading-4 text-slate-400">Ini menunjukkan partisipasi personel unit, bukan penetapan unit sebagai pemilik program Academy.</p>
                </section>
                <section className="rounded-lg border border-slate-200 bg-white p-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-slate-800">Laporan terkait</h4>
                    <Link href="/laporan" className="text-xs font-semibold text-[#8a6800] hover:underline">Buka laporan</Link>
                  </div>
                  {!reportsReady || !activitiesReady ? <p className="mt-3 text-xs text-slate-500">Memuat laporan…</p> : selectedBureauReports.length ? (
                    <div className="mt-3 space-y-2">
                      {selectedBureauReports.slice(0, 5).map((report) => {
                        const activity = activities.find((item) => item.id === report.relatedActivityId);
                        return <article key={report.id} className="rounded-md bg-slate-50 p-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <strong className="text-sm text-slate-800">{report.title}</strong>
                            <StatusPill value={report.status}/>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-500">{report.category} · Prioritas {report.priority} · {formatDemoDate(report.date)}</p>
                          <p className="mt-1 text-xs text-slate-600">Kegiatan: {activity?.title ?? "Kegiatan terkait tidak tersedia"}</p>
                        </article>;
                      })}
                    </div>
                  ) : <p className="mt-3 rounded-md bg-slate-50 p-3 text-xs leading-5 text-slate-500">Belum ada laporan yang ditautkan ke kegiatan milik biro ini.</p>}
                </section>
                <section className="rounded-lg border border-slate-200 bg-white p-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-slate-800">Dokumen dan bukti administrasi</h4>
                    <Link href="/dokumen" className="text-xs font-semibold text-[#8a6800] hover:underline">Buka dokumen</Link>
                  </div>
                  {!documentsReady || !activitiesReady || !reportsReady ? <p className="mt-3 text-xs text-slate-500">Memuat metadata dokumen…</p> : selectedBureauDocuments.length ? (
                    <div className="mt-3 space-y-2">
                      {selectedBureauDocuments.slice(0, 5).map((document) => (
                        <article key={document.id} className="rounded-md bg-slate-50 p-3">
                          <strong className="text-sm text-slate-800">{document.title}</strong>
                          <p className="mt-1 text-[11px] text-slate-500">{document.category} · Versi {document.version || "1.0"} · {document.classification || "Internal"}</p>
                          <p className="mt-1 text-xs text-slate-600">{document.fileName || "Metadata tanpa nama file"}</p>
                        </article>
                      ))}
                    </div>
                  ) : <p className="mt-3 rounded-md bg-slate-50 p-3 text-xs leading-5 text-slate-500">Belum ada dokumen yang dimiliki biro atau ditautkan ke kegiatan/laporannya.</p>}
                  <p className="mt-2 text-[10px] leading-4 text-slate-400">Yang ditampilkan hanya metadata dokumen demo; konten berkas belum diunggah.</p>
                </section>
              </div>
            </section>
            <p className="demo-context-disclaimer">Struktur ini merupakan konfigurasi demonstrasi, bukan pengesahan jabatan. Penanggung jawab biro adalah penempatan contoh. Bagian yang masih memiliki personel harus dikosongkan sebelum dihapus.</p>
          </div> : <div className="demo-workspace-empty">Pilih biro pada hierarki untuk membuka detail.</div>}</WorkspacePanel>
        </div>
      </>}

      {module === "academy" && <>
        <section className="demo-workspace-stats">
          <Stat label="Program" value={String(programs.length)} detail="Katalog simulasi"/>
          <Stat label="Kapasitas peserta" value={participants.toLocaleString("id-ID")} detail="Akumulasi kapasitas"/>
          <Stat label="Peserta terdaftar" value={String(academyEnrollments.length)} detail="Pendaftaran lokal"/>
          <Stat label="Lulus evaluasi" value={String(academyPassedCount)} detail="Ambang nilai ≥ 70"/>
        </section>
        <div className="demo-workspace-split">
          <WorkspacePanel title="KATALOG PEMBELAJARAN">
            <div className="demo-workspace-toolbar">
              <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari program atau kategori…" aria-label="Cari program"/>
              <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter program">
                <option>Semua status</option>{programStatuses.map((value) => <option key={value}>{value}</option>)}
              </select>
            </div>
            <div className="demo-program-list">
              {programsFiltered.map((program) => {
                const enrolled = academyEnrollments.filter((item) => item.programId === program.id).length;
                return <button type="button" key={program.id} onClick={() => setSelectedProgramId(program.id)} className={"demo-program-row"+(selectedProgram?.id===program.id?" is-selected":"")}>
                  <span className="demo-program-icon">▣</span>
                  <span className="demo-program-main"><strong>{program.title}</strong><small>{program.type} · {program.date} · {enrolled}/{program.people} peserta</small></span>
                  <StatusPill value={program.status}/>
                  <span className="demo-row-chevron">›</span>
                </button>;
              })}
              {programsFiltered.length===0 && <div className="demo-workspace-empty">Program tidak ditemukan.</div>}
            </div>
          </WorkspacePanel>
          <WorkspacePanel title="DETAIL PROGRAM">
            {selectedProgram ? <div className="demo-record-context">
              <span className="demo-workspace-eyebrow">{selectedProgram.type} · {selectedProgram.id}</span>
              <h2 className="demo-context-title">{selectedProgram.title}</h2>
              <StatusPill value={selectedProgram.status}/>
              <dl className="demo-record-fields">
                <div><dt>Tanggal</dt><dd>{new Date(selectedProgram.date+"T00:00:00").toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"})}</dd></div>
                <div><dt>Kapasitas</dt><dd>{selectedProgram.people.toLocaleString("id-ID")} peserta</dd></div>
                <div><dt>Terdaftar</dt><dd>{selectedProgramEnrollments.length} peserta</dd></div>
                <div><dt>Hadir</dt><dd>{selectedProgramEnrollments.filter((item) => item.attendance === "Hadir").length} peserta</dd></div>
                <div><dt>Lulus</dt><dd>{selectedProgramEnrollments.filter((item) => item.result === "Lulus").length} peserta</dd></div>
                <div><dt>Progress program</dt><dd>{selectedProgram.progress}%</dd></div>
              </dl>
              <div className="demo-progress-track"><i style={{width:selectedProgram.progress+"%"}}/></div>
              <button type="button" className="input-flow-inline-action" onClick={() => openEditProgram(selectedProgram)}>Ubah program</button>
              <p className="demo-context-disclaimer">Program, jadwal dan peserta adalah data sintetis; bukan daftar pelatihan resmi.</p>
            </div> : <div className="demo-workspace-empty">Pilih program dari katalog untuk melihat detail.</div>}
          </WorkspacePanel>
        </div>

        <WorkspacePanel title="PESERTA · KEHADIRAN · EVALUASI">
          {selectedProgram ? <>
            <div className="demo-academy-enrollment-context">
              <div><span>PROGRAM TERPILIH</span><strong>{selectedProgram.title}</strong><small>{selectedProgramEnrollments.length} dari {selectedProgram.people} kapasitas · Ambang kelulusan {academyPassingScore}/100</small></div>
              <button type="button" className="demo-academy-export" onClick={exportAcademyParticipants} disabled={selectedProgramEnrollments.length === 0}>Ekspor peserta CSV</button>
            </div>
            <form className="demo-academy-enrollment-form" onSubmit={enrollAcademyParticipant}>
              <label><span>Tambah peserta aktif</span>
                <select aria-label="Pilih peserta Academy" value={academyParticipantId} onChange={(event) => setAcademyParticipantId(event.target.value)} required>
                  <option value="">Pilih personel</option>
                  {activeAcademyPeople.filter((person) => !academyEnrollments.some((item) => item.programId === selectedProgram.id && item.personId === person.id)).map((person) => <option key={person.id} value={person.id}>{person.name} · {person.unit}</option>)}
                </select>
              </label>
              <button type="submit" disabled={!academyParticipantId || selectedProgram.status === "Selesai" || selectedProgramEnrollments.length >= selectedProgram.people}>Daftarkan peserta</button>
              <p>Hanya personel berstatus Aktif yang dapat dipilih. Satu personel hanya satu kali per program; program Selesai tidak menerima pendaftaran baru.</p>
            </form>
            <div className="demo-academy-enrollment-list">
              {selectedProgramEnrollments.length ? selectedProgramEnrollments.map((enrollment) => (
                <article key={enrollment.id} className="demo-academy-enrollment-card">
                  <div className="demo-academy-enrollment-person">
                    <div><strong>{enrollment.personName}</strong><small>{enrollment.personUnit} · {enrollment.personRegion} · Terdaftar {new Date(enrollment.enrolledAt).toLocaleDateString("id-ID",{day:"2-digit",month:"short",year:"numeric"})}</small></div>
                    <div className="demo-academy-enrollment-status"><StatusPill value={enrollment.attendance}/><StatusPill value={enrollment.result}/></div>
                  </div>
                  <div className="demo-academy-evaluation-grid">
                    <label><span>Rekap kehadiran</span>
                      <select aria-label={"Kehadiran " + enrollment.personName} value={enrollment.attendance} onChange={(event) => updateAcademyAttendance(enrollment.id, event.target.value as AcademyAttendance)}>
                        {(["Belum direkap","Hadir","Izin","Tidak hadir"] as AcademyAttendance[]).map((value) => <option key={value}>{value}</option>)}
                      </select>
                    </label>
                    <form onSubmit={(event) => saveAcademyEvaluation(event, enrollment)}>
                      <label><span>Nilai evaluasi (0–100)</span><input name="score" aria-label={"Nilai evaluasi " + enrollment.personName} type="number" min="0" max="100" step="1" defaultValue={enrollment.score ?? ""} disabled={enrollment.attendance !== "Hadir"} required/></label>
                      <label><span>Catatan evaluasi</span><textarea name="note" defaultValue={enrollment.evaluationNote} placeholder="Catatan pembelajaran / umpan balik" disabled={enrollment.attendance !== "Hadir"}/></label>
                      <button type="submit" disabled={enrollment.attendance !== "Hadir"}>Simpan evaluasi</button>
                    </form>
                    <div className="demo-academy-certificate">
                      <span>Status sertifikat (simulasi)</span>
                      <StatusPill value={enrollment.certificateStatus}/>
                      {enrollment.certificateCode && <small>Referensi: {enrollment.certificateCode}</small>}
                      {enrollment.certificateStatus === "Siap dicatat (simulasi)" && <button type="button" onClick={() => recordAcademyCertificate(enrollment)}>Catat sertifikat simulasi</button>}
                    </div>
                  </div>
                </article>
              )) : <div className="demo-workspace-empty">Belum ada peserta pada program ini. Daftarkan personel Aktif menggunakan formulir di atas.</div>}
            </div>
            <p className="demo-context-disclaimer">Kehadiran dan evaluasi adalah catatan latihan. Nilai minimum 70 dan status sertifikat di atas hanya aturan simulasi; tidak menerbitkan sertifikat resmi atau dokumen PDF.</p>
          </> : <div className="demo-workspace-empty">Pilih program terlebih dahulu untuk mendaftarkan peserta.</div>}
        </WorkspacePanel>

        <WorkspacePanel title="RIWAYAT AKADEMY · SIMULASI">
          <div className="demo-history-list compact">
            {academyHistory.filter((item) => !selectedProgram || item.programId === selectedProgram.id).slice(0, 12).map((item) => (
              <article key={item.id}><span className="demo-history-dot"/><div><strong>{item.action} · {item.participantName}</strong><small>{new Date(item.changedAt).toLocaleString("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"})}</small><p>{item.detail}</p></div></article>
            ))}
            {academyHistory.filter((item) => !selectedProgram || item.programId === selectedProgram.id).length === 0 && <div className="demo-workspace-empty">Belum ada riwayat peserta, kehadiran, atau evaluasi untuk program ini.</div>}
          </div>
        </WorkspacePanel>
      </>}

      {showPersonForm && <InputFlowModal title={editingPersonId ? "Ubah profil personel" : "Tambah personel"} description="Isi formulir terarah. Kolom bertanda * wajib dilengkapi." steps={personSteps} onClose={() => setShowPersonForm(false)} onSubmit={savePerson} submitLabel={editingPersonId ? "Simpan perubahan" : "Simpan personel demo"}/>}
      {showProgramForm && <InputFlowModal title={editingProgramId ? "Ubah program Academy" : "Tambah program Academy"} description="Susun informasi program, jadwal dan kapasitas secara berurutan." steps={programSteps} onClose={() => setShowProgramForm(false)} onSubmit={saveProgram} submitLabel={editingProgramId ? "Simpan perubahan" : "Simpan program demo"}/>}
      {showUnitForm && <InputFlowModal title={editingUnit ? "Ubah unit organisasi" : "Tambah unit organisasi"} description="Kelola biro, bagian, atau unit pendukung pada struktur simulasi." steps={unitSteps} onClose={() => { setShowUnitForm(false); setEditingUnit(null); setUnitFormError(""); }} onSubmit={saveUnit} submitLabel={editingUnit ? "Simpan perubahan" : "Tambahkan unit demo"} />}
    </div>
  );
}
