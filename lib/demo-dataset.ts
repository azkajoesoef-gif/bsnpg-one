import { organizationBureaus } from "@/lib/organization-structure";

export type DemoPerson = {
  id: string;
  name: string;
  position: string;
  unit: string;
  section: string;
  status: "Aktif" | "Perlu verifikasi" | "Cuti" | "Nonaktif";
  region: string;
  email: string;
  phone: string;
  joinedAt: string;
};

export type DemoWitness = {
  id: string;
  name: string;
  phone: string;
  city: string;
  district: string;
  village: string;
  tps: string | null;
  status: "Perlu verifikasi" | "Terverifikasi" | "Ditugaskan" | "Belum check-in" | "Aktif di TPS" | "Selesai";
  checkinAt: string | null;
  coordinator: string;
};

export type DemoFieldReport = {
  id: string;
  witnessId: string;
  category: string;
  priority: "Rendah" | "Sedang" | "Tinggi" | "Mendesak";
  description: string;
  createdAt: string;
  status: "Diterima" | "Ditinjau" | "Perlu informasi" | "Ditindaklanjuti" | "Selesai";
  attachmentName: string | null;
};

const firstNames = [
  "Aditya","Agung","Aisyah","Akbar","Amelia","Ananda","Andika","Annisa","Ardi","Arif",
  "Aulia","Bagas","Bima","Cahya","Citra","Daffa","Dewi","Dimas","Dinda","Dwi",
  "Farhan","Fauzan","Fitri","Gilang","Hana","Hendra","Indah","Intan","Irfan","Kartika",
  "Laras","Maya","Melati","Nadia","Naufal","Nisa","Nurul","Pratama","Putri","Rafi",
  "Rahma","Rangga","Rani","Rizky","Salsa","Satria","Siti","Teguh","Tiara","Wahyu",
];
const familyNames = [
  "Pradana","Kusuma","Wijaya","Saputra","Permata","Ramadhan","Purnama","Nugraha",
  "Wibowo","Lestari","Mahendra","Anggraini","Firmansyah","Utami","Hidayat","Kurniawan",
];
const regions = ["Jakarta Pusat","Jakarta Utara","Jakarta Barat","Jakarta Selatan","Jakarta Timur","Kepulauan Seribu"];

export const demoPersonel: DemoPerson[] = Array.from({ length: 48 }, (_, index) => {
  const bureau = organizationBureaus[index % organizationBureaus.length];
  const section = bureau.sections[Math.floor(index / organizationBureaus.length) % bureau.sections.length];
  const name = firstNames[(index * 7 + 3) % firstNames.length] + " " + familyNames[(index * 5 + Math.floor(index / firstNames.length)) % familyNames.length];
  const statuses: DemoPerson["status"][] = [
    "Aktif","Aktif","Aktif","Aktif","Aktif","Aktif","Aktif","Aktif",
    "Perlu verifikasi","Aktif","Aktif","Cuti","Aktif","Aktif","Aktif","Aktif",
    "Aktif","Nonaktif","Aktif","Aktif","Perlu verifikasi","Aktif","Aktif","Aktif",
  ];
  const status = statuses[index % statuses.length];
  const position = index % 12 === 0 ? "Koordinator Bidang" :
    index % 7 === 0 ? "Analis Data dan Administrasi" :
    index % 5 === 0 ? "Staf Verifikasi" :
    index % 3 === 0 ? "Staf Perencanaan" : "Staf Pelaksana";
  return {
    id: "DEMO-PER-" + String(index + 1).padStart(4, "0"),
    name,
    position,
    unit: bureau.name,
    section,
    status,
    region: regions[index % regions.length],
    email: "personel" + String(index + 1).padStart(3, "0") + "@example.test",
    phone: "08••••••" + String(1100 + index).slice(-4),
    joinedAt: new Date(Date.UTC(2026, 3 + (index % 8), 2 + (index % 25))).toISOString(),
  };
});

type RegionSeed = { city: string; district: string; villages: string[] };
const regionSeeds: RegionSeed[] = [
  { city:"Jakarta Pusat", district:"Gambir", villages:["Cideng","Duri Pulo","Gambir","Kebon Kelapa"] },
  { city:"Jakarta Pusat", district:"Menteng", villages:["Cikini","Gondangdia","Kebon Sirih","Pegangsaan"] },
  { city:"Jakarta Pusat", district:"Tanah Abang", villages:["Bendungan Hilir","Kampung Bali","Karet Tengsin","Petamburan"] },
  { city:"Jakarta Pusat", district:"Kemayoran", villages:["Kebon Kosong","Kemayoran","Serdang","Utan Panjang"] },
  { city:"Jakarta Utara", district:"Tanjung Priok", villages:["Kebon Bawang","Papanggo","Sungai Bambu","Warakas"] },
  { city:"Jakarta Utara", district:"Kelapa Gading", villages:["Kelapa Gading Barat","Kelapa Gading Timur","Pegangsaan Dua","Sunter Agung"] },
  { city:"Jakarta Utara", district:"Penjaringan", villages:["Kamal Muara","Kapuk Muara","Pejagalan","Pluit"] },
  { city:"Jakarta Utara", district:"Koja", villages:["Koja","Lagoa","Rawa Badak Selatan","Tugu Utara"] },
  { city:"Jakarta Barat", district:"Kebon Jeruk", villages:["Duri Kepa","Kedoya Selatan","Kedoya Utara","Sukabumi Selatan"] },
  { city:"Jakarta Barat", district:"Cengkareng", villages:["Cengkareng Barat","Cengkareng Timur","Duri Kosambi","Rawa Buaya"] },
  { city:"Jakarta Barat", district:"Grogol Petamburan", villages:["Grogol","Jelambar","Tanjung Duren Selatan","Tomang"] },
  { city:"Jakarta Barat", district:"Palmerah", villages:["Jatipulo","Kemanggisan","Palmerah","Slipi"] },
  { city:"Jakarta Selatan", district:"Cilandak", villages:["Cilandak Barat","Cipete Selatan","Lebak Bulus","Pondok Labu"] },
  { city:"Jakarta Selatan", district:"Kebayoran Baru", villages:["Gandaria Utara","Gunung","Kramat Pela","Pulo"] },
  { city:"Jakarta Selatan", district:"Tebet", villages:["Bukit Duri","Kebon Baru","Manggarai","Tebet Barat"] },
  { city:"Jakarta Selatan", district:"Pasar Minggu", villages:["Jati Padang","Kebagusan","Pejaten Barat","Ragunan"] },
  { city:"Jakarta Timur", district:"Duren Sawit", villages:["Duren Sawit","Klender","Pondok Bambu","Pondok Kelapa"] },
  { city:"Jakarta Timur", district:"Jatinegara", villages:["Bidara Cina","Cipinang Cempedak","Kampung Melayu","Rawa Bunga"] },
  { city:"Jakarta Timur", district:"Cakung", villages:["Cakung Barat","Cakung Timur","Penggilingan","Pulo Gebang"] },
  { city:"Jakarta Timur", district:"Matraman", villages:["Kayu Manis","Palmeriam","Pisangan Baru","Utan Kayu Selatan"] },
  { city:"Kepulauan Seribu", district:"Kepulauan Seribu Utara", villages:["Pulau Harapan","Pulau Kelapa","Pulau Panggang","Pulau Sabira"] },
  { city:"Kepulauan Seribu", district:"Kepulauan Seribu Selatan", villages:["Pulau Pari","Pulau Tidung","Pulau Untung Jawa","Pulau Lancang"] },
];

const coordinators = ["Koordinator Wilayah A","Koordinator Wilayah B","Koordinator Wilayah C","Koordinator Wilayah D","Koordinator Wilayah E","Koordinator Wilayah F"];
const witnessStatuses: DemoWitness["status"][] = [
  "Perlu verifikasi","Terverifikasi","Ditugaskan","Belum check-in",
  "Aktif di TPS","Selesai","Terverifikasi","Ditugaskan",
];
export const demoWitnesses: DemoWitness[] = regionSeeds.flatMap((region, regionIndex) =>
  region.villages.map((village, villageIndex) => {
    const index = regionIndex * 4 + villageIndex;
    const status = witnessStatuses[(index * 5 + regionIndex) % witnessStatuses.length];
    const name = firstNames[(index * 11 + 2) % firstNames.length] + " " + familyNames[(index * 3 + 1) % familyNames.length];
    const checkinAt = status === "Aktif di TPS" || status === "Selesai"
      ? new Date(Date.UTC(2026, 11, 3, 0, 5 + (index % 90), 0)).toISOString()
      : null;
    return {
      id: "DEMO-SAK-" + String(index + 1).padStart(4, "0"),
      name,
      phone: "08••••••" + String(4100 + index).slice(-4),
      city: region.city,
      district: region.district,
      village,
      tps: status === "Perlu verifikasi" || status === "Terverifikasi" ? null : "TPS-DEMO-" + String(index + 1).padStart(3, "0"),
      status,
      checkinAt,
      coordinator: coordinators[regionIndex % coordinators.length],
    };
  })
);

const reportCategories = ["Kendala kehadiran","Kendala logistik","Koneksi dan perangkat","Kelengkapan administrasi","Koordinasi wilayah","Ketidaksesuaian prosedur","Permintaan informasi"];
const reportDescriptions = [
  "Konfirmasi kehadiran petugas pengganti masih menunggu jawaban koordinator kelurahan.",
  "Paket formulir dan perlengkapan tulis belum diterima lengkap di titik simulasi.",
  "Perangkat komunikasi perlu diuji ulang karena koneksi data tidak stabil di lokasi.",
  "Dokumen daftar hadir belum ditandatangani seluruh peserta briefing.",
  "Jadwal pengarahan bergeser dan perlu disampaikan ulang kepada tim wilayah.",
  "Salinan panduan prosedur yang digunakan tim belum menggunakan versi revisi terakhir.",
  "Petugas meminta penjelasan tambahan mengenai urutan pengisian formulir.",
  "Bukti dokumentasi kegiatan perlu dilengkapi dengan keterangan waktu dan lokasi.",
  "Daftar kontak koordinator perlu diperbarui pada lembar kerja simulasi.",
  "Perlu pemeriksaan ulang kesesuaian label dan kode titik penugasan.",
];
const reportStatuses: DemoFieldReport["status"][] = ["Diterima","Ditinjau","Ditindaklanjuti","Selesai","Perlu informasi"];
const priorities: DemoFieldReport["priority"][] = ["Rendah","Sedang","Sedang","Tinggi","Mendesak"];
export const demoFieldReports: DemoFieldReport[] = Array.from({ length: 32 }, (_, index) => {
  const witness = demoWitnesses[(index * 7 + 5) % demoWitnesses.length];
  const dayOffset = index % 18;
  return {
    id: "DEMO-LAP-" + String(index + 1).padStart(4, "0"),
    witnessId: witness.id,
    category: reportCategories[index % reportCategories.length],
    priority: priorities[(index * 3 + 1) % priorities.length],
    description: reportDescriptions[(index * 7 + 2) % reportDescriptions.length],
    createdAt: new Date(Date.UTC(2026, 11, 3 - dayOffset, 0, 15 + (index % 40), 0)).toISOString(),
    status: reportStatuses[(index * 2 + 1) % reportStatuses.length],
    attachmentName: index % 3 === 0 ? "DEMO-lampiran-" + String(index + 1).padStart(3, "0") + ".jpg" : null,
  };
});

export const demoTrainingPrograms = [
  ["AC-001","Orientasi Sistem Operasi Saksi","Pelatihan dasar","2026-12-08",120,86,"Berlangsung"],
  ["AC-002","Administrasi dan Dokumentasi TPS","Kelas teknis","2026-12-10",84,58,"Berlangsung"],
  ["AC-003","Etika, Integritas, dan Kepatuhan Saksi","E-learning","2026-12-14",240,34,"Pendaftaran"],
  ["AC-004","Penggunaan Aplikasi Pelaporan Lapangan","Kelas teknis","2026-12-16",96,0,"Pendaftaran"],
  ["AC-005","Koordinasi Berjenjang Tingkat Kecamatan","Workshop","2026-12-19",72,0,"Direncanakan"],
  ["AC-006","Pengenalan Alur dan Formulir Pemilu","Pelatihan dasar","2026-11-18",150,100,"Selesai"],
  ["AC-007","Komunikasi dan Eskalasi Kendala","Kelas teknis","2026-11-25",64,100,"Selesai"],
  ["AC-008","Validasi Data dan Pengelolaan Dokumen","Workshop","2027-01-08",54,0,"Direncanakan"],
  ["AC-009","Simulasi Penugasan dan Check-in","Simulasi","2027-01-12",180,0,"Direncanakan"],
  ["AC-010","Pengelolaan Insiden dan Pelaporan","Kelas teknis","2027-01-18",80,0,"Direncanakan"],
  ["AC-011","Orientasi Koordinator Wilayah","Pelatihan dasar","2027-01-22",48,0,"Direncanakan"],
  ["AC-012","Evaluasi dan Pembelajaran Pasca-Kegiatan","E-learning","2027-01-29",200,0,"Direncanakan"],
].map(([id,title,type,date,people,progress,status]) => ({
  id: String(id), title: String(title), type: String(type), date: String(date),
  people: Number(people), progress: Number(progress), status: String(status),
}));

export const demoSeedVersion = "2026-12-03-v3";
