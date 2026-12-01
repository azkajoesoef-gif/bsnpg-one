export type DemoActivity = {
  id: string;
  title: string;
  category: string;
  date: string;
  location: string;
  status: "Direncanakan" | "Berlangsung" | "Selesai";
  summary: string;
};

export type DemoReport = {
  id: string;
  title: string;
  category: string;
  date: string;
  status: "Draft" | "Ditinjau" | "Final";
  summary: string;
};

export type DemoDocument = {
  id: string;
  title: string;
  category: string;
  date: string;
  description: string;
  fileName: string;
};

export type DemoPersonnelRecord = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  position: string | null;
  department_id: string | null;
  status: string | null;
  created_at: string;
  department_name: string | null;
};

export type DemoDepartment = {
  id: string;
  name: string;
  description: string | null;
  parent_id: string | null;
  head_member_id: string | null;
};

export const demoDepartments: DemoDepartment[] = [
  {
    id: "demo-department-coordination",
    name: "Unit Koordinasi Demo",
    description: "Contoh unit untuk demonstrasi organisasi.",
    parent_id: null,
    head_member_id: null,
  },
  {
    id: "demo-department-training",
    name: "Unit Pelatihan Demo",
    description: "Contoh unit pelatihan dalam mode demonstrasi.",
    parent_id: "demo-department-coordination",
    head_member_id: null,
  },
];

export const demoPersonnelRecords: DemoPersonnelRecord[] = [
  {
    id: "demo-member-001",
    full_name: "Personel Demonstrasi 001",
    email: "personel001@example.test",
    phone: null,
    position: "Koordinator Simulasi",
    department_id: "demo-department-coordination",
    status: "Aktif",
    created_at: "2026-08-01T00:00:00.000Z",
    department_name: "Unit Koordinasi Demo",
  },
  {
    id: "demo-member-002",
    full_name: "Personel Demonstrasi 002",
    email: "personel002@example.test",
    phone: null,
    position: "Peserta Pelatihan",
    department_id: "demo-department-training",
    status: "Aktif",
    created_at: "2026-08-02T00:00:00.000Z",
    department_name: "Unit Pelatihan Demo",
  },
  {
    id: "demo-member-003",
    full_name: "Personel Demonstrasi 003",
    email: "personel003@example.test",
    phone: null,
    position: "Staf Simulasi",
    department_id: null,
    status: "Perlu Verifikasi",
    created_at: "2026-08-03T00:00:00.000Z",
    department_name: null,
  },
];

export type DemoTraining = {
  id: string;
  title: string;
  description: string;
  training_date: string;
  created_at: string;
};

export const demoTrainings: DemoTraining[] = [
  {
    id: "demo-training-001",
    title: "Bimbingan Teknis Pelaporan Saksi",
    description: "Materi simulasi untuk demonstrasi BSNPG Academy.",
    training_date: "2026-12-15",
    created_at: "2026-09-01T00:00:00.000Z",
  },
  {
    id: "demo-training-002",
    title: "Orientasi Administrasi Pemilu",
    description: "Contoh program pelatihan; bukan data live.",
    training_date: "2026-11-18",
    created_at: "2026-08-15T00:00:00.000Z",
  },
  {
    id: "demo-training-003",
    title: "Komunikasi dan Koordinasi Wilayah",
    description: "Program contoh untuk navigasi dan preview Academy.",
    training_date: "2027-01-20",
    created_at: "2026-08-10T00:00:00.000Z",
  },
];

export const demoActivities: DemoActivity[] = [
  {
    id: "demo-activity-001",
    title: "Bimbingan Teknis Pelaporan Saksi",
    category: "Pelatihan",
    date: "2026-10-12",
    location: "Jakarta Pusat",
    status: "Direncanakan",
    summary: "Contoh agenda bimbingan teknis untuk demonstrasi modul.",
  },
  {
    id: "demo-activity-002",
    title: "Konsolidasi Koordinator Wilayah",
    category: "Koordinasi",
    date: "2026-09-20",
    location: "Jakarta Selatan",
    status: "Berlangsung",
    summary: "Contoh kegiatan koordinasi internal dengan data simulasi.",
  },
  {
    id: "demo-activity-003",
    title: "Simulasi Orientasi Saksi",
    category: "Simulasi",
    date: "2026-08-28",
    location: "Jakarta Timur",
    status: "Selesai",
    summary: "Contoh simulasi alur orientasi dan pembekalan.",
  },
];

export const demoReports: DemoReport[] = [
  {
    id: "demo-report-001",
    title: "Ringkasan Kegiatan Wilayah",
    category: "Kegiatan",
    date: "2026-10-01",
    status: "Ditinjau",
    summary: "Ringkasan demonstrasi untuk agenda dan tindak lanjut wilayah.",
  },
  {
    id: "demo-report-002",
    title: "Laporan Evaluasi Pelatihan",
    category: "Academy",
    date: "2026-09-14",
    status: "Draft",
    summary: "Contoh format evaluasi pelatihan; bukan data hasil nyata.",
  },
  {
    id: "demo-report-003",
    title: "Rekapitulasi Administrasi Bulanan",
    category: "Administrasi",
    date: "2026-08-31",
    status: "Final",
    summary: "Contoh dokumen rekap administrasi untuk demonstrasi.",
  },
];

export const demoDocuments: DemoDocument[] = [
  {
    id: "demo-document-001",
    title: "Template Notulensi Rapat",
    category: "Template",
    date: "2026-09-05",
    description: "Template contoh untuk mencatat hasil rapat.",
    fileName: "DEMO-template-notulensi.txt",
  },
  {
    id: "demo-document-002",
    title: "Panduan Administrasi Kegiatan",
    category: "Panduan",
    date: "2026-08-18",
    description: "Contoh panduan alur administrasi kegiatan.",
    fileName: "DEMO-panduan-administrasi.txt",
  },
  {
    id: "demo-document-003",
    title: "Formulir Evaluasi Pelatihan",
    category: "Formulir",
    date: "2026-07-22",
    description: "Formulir demo untuk catatan evaluasi.",
    fileName: "DEMO-formulir-evaluasi.txt",
  },
];