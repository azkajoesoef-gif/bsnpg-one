import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getVerifiedClaims } from "@/lib/auth";
import { additionalOrganizationUnits, coreLeadershipPositions, organizationBureaus } from "@/lib/organization-structure";
import { demoPersonel, demoWitnesses, demoFieldReports, demoTrainingPrograms } from "@/lib/demo-dataset";
import { demoActivities, demoReports, demoDocuments } from "@/lib/prototype-data";

type ChatMessage = { role: "user" | "assistant"; content: string };
type MetricValue = { count: number | null; available: boolean; note: string };
type AssistantContext = {
  capturedAt: string;
  source: string;
  metrics: Record<string, MetricValue>;
  departments: { name: string; personnelCount: number | null }[];
  personnel: { status: string | null; department: string | null }[];
  personnelRecords: { available: boolean; note: string };
  activities: { title: string; category: string; activity_date: string | null; status: string | null }[];
  reports: { title: string; category: string; report_date: string; status: string | null }[];
  documents: { title: string; category: string }[];
  issues: string[];
  witnessPortal: string;
};

function errorLabel(error: { code?: string } | null) {
  if (!error) return "";
  if (error.code === "42501" || error.code === "PGRST301") return "Akses dibatasi oleh kebijakan akun.";
  if (error.code === "PGRST205" || error.code === "42P01") return "Tabel belum tersedia pada Data API.";
  return "Layanan data tidak dapat diakses.";
}

async function loadContext(db: Awaited<ReturnType<typeof createClient>>): Promise<AssistantContext> {
  const [
    membersCount, departmentsCount, activitiesCount, reportsCount, documentsCount, trainingsCount,
    members, departments, activities, reports, documents,
  ] = await Promise.all([
    db.from("members").select("id", { count: "exact", head: true }),
    db.from("departments").select("id", { count: "exact", head: true }),
    db.from("activities").select("id", { count: "exact", head: true }),
    db.from("reports").select("id", { count: "exact", head: true }),
    db.from("documents").select("id", { count: "exact", head: true }),
    db.from("trainings").select("id", { count: "exact", head: true }),
    db.from("members").select("status,department_id").limit(500),
    db.from("departments").select("id,name").order("name").limit(80),
    db.from("activities").select("title,category,activity_date,status").order("activity_date", { ascending: false }).limit(20),
    db.from("reports").select("title,category,report_date,status").order("report_date", { ascending: false }).limit(20),
    db.from("documents").select("title,category").order("created_at", { ascending: false }).limit(20),
  ]);

  const metric = (result: { count: number | null; error: { code?: string } | null }) => ({
    count: result.error ? null : (result.count ?? 0),
    available: !result.error,
    note: errorLabel(result.error),
  });
  const unitName = new Map((departments.data ?? []).map((unit) => [unit.id, unit.name]));
  const personnelByUnit = new Map<string, number>();
  for (const person of members.data ?? []) {
    const unit = person.department_id ? unitName.get(person.department_id) : null;
    if (unit) personnelByUnit.set(unit, (personnelByUnit.get(unit) ?? 0) + 1);
  }

  return {
    capturedAt: new Date().toISOString(),
    source: "Snapshot Supabase untuk sesi login saat ini; hasil mengikuti Row Level Security.",
    metrics: {
      personnel: metric(membersCount), departments: metric(departmentsCount),
      activities: metric(activitiesCount), reports: metric(reportsCount),
      documents: metric(documentsCount), trainings: metric(trainingsCount),
    },
    departments: departments.error ? [] : (departments.data ?? []).map((u) => ({
      name: u.name,
      personnelCount: members.error ? null : (personnelByUnit.get(u.name) ?? 0),
    })),
    personnel: members.error ? [] : (members.data ?? []).map((p) => ({
      status: p.status,
      department: p.department_id ? unitName.get(p.department_id) ?? null : null,
    })),
    personnelRecords: {
      available: !members.error,
      note: errorLabel(members.error),
    },
    activities: activities.error ? [] : activities.data ?? [],
    reports: reports.error ? [] : reports.data ?? [],
    documents: documents.error ? [] : documents.data ?? [],
    issues: [
      ["Personel", members.error], ["Organisasi", departments.error],
      ["Kegiatan", activities.error], ["Laporan", reports.error],
      ["Dokumen", documents.error], ["Academy", trainingsCount.error],
    ].filter((entry) => Boolean(entry[1])).map((entry) => entry[0] + ": " + errorLabel(entry[1] as { code?: string })),
    witnessPortal: "Portal Saksi masih memakai data simulasi lokal browser; belum ada data saksi, penugasan TPS, atau check-in riil yang dapat dibaca dari Supabase.",
  };
}

function metricText(context: AssistantContext, key: keyof AssistantContext["metrics"], label: string) {
  const value = context.metrics[key];
  return label + ": " + (value?.available ? Number(value.count ?? 0).toLocaleString("id-ID") : "belum dapat diakses");
}

function distribution(rows: Array<{ status?: string | null }>) {
  const counts = new Map<string, number>();
  rows.forEach((row) => {
    const status = row.status?.trim() || "Tidak ditentukan";
    counts.set(status, (counts.get(status) ?? 0) + 1);
  });
  return [...counts.entries()].map(([status, count]) => status + ": " + count).join(", ") || "Belum ada data";
}

function dataAnswer(question: string, c: AssistantContext) {
  const q = question.toLocaleLowerCase("id-ID");
  if (/saksi|tps|check.?in|penugasan|petugas lapangan/.test(q)) {
    return c.witnessPortal + "\n\nAgar pemantauan nyata berjalan, data saksi, penugasan per kecamatan/kelurahan/TPS, check-in, dan laporan lapangan harus disimpan pada tabel operasional, bukan hanya simulasi browser.";
  }
  if (/ketua|ketua umum|pimpinan|kepala bsnpg|siapa.*(?:memimpin|pemimpin)/.test(q)) {
    if (!c.personnelRecords.available) {
      return "Saya belum dapat memverifikasi nama pimpinan BSNPG dari database. Akses ke daftar personel dibatasi oleh kebijakan akun (" + c.personnelRecords.note + "). Ini tidak berarti jabatan tersebut kosong. Minta administrator memeriksa izin baca tabel members dan data jabatan pimpinan.";
    }
    return "Nama Ketua/pimpinan BSNPG belum tersedia dalam konteks yang diberikan kepada AI. Untuk menjaga privasi, snapshot saat ini hanya memuat status dan hubungan unit; nama serta jabatan individu tidak dikirim ke model. Ini bukan bukti bahwa BSNPG tidak memiliki ketua. Data pimpinan perlu dimasukkan ke direktori kepengurusan yang dapat dibaca akun ini.";
  }
  if (/personel|pengurus|anggota|pegawai/.test(q)) {
    if (!c.metrics.personnel.available) return "Metrik personel belum dapat dibaca: " + c.metrics.personnel.note;
    if (!c.personnelRecords.available) {
      return metricText(c, "personnel", "Total personel yang terhitung") + "\n\nNamun daftar personel dan distribusinya tidak dapat dibaca karena: " + c.personnelRecords.note + ". Angka per unit tidak akan ditampilkan sebagai nol karena datanya belum dapat diverifikasi.";
    }
    const byStatus = distribution(c.personnel);
    const byDepartment = c.departments.map((unit) => "- " + unit.name + ": " + (unit.personnelCount === null ? "belum dapat diverifikasi" : unit.personnelCount + " personel")).join("\n");
    return metricText(c, "personnel", "Total personel") + "\nDistribusi status: " + byStatus + "\n\nDistribusi per unit:\n" + (byDepartment || "Belum ada rincian unit.") + "\n\nNama, jabatan individual, nomor telepon, dan email tidak dikirim ke model AI.";
  }
  if (/organisasi|struktur|unit|biro|departemen/.test(q)) {
    const list = c.departments.map((u) => "- " + u.name + ": " + (u.personnelCount === null ? "jumlah personel belum dapat diverifikasi" : u.personnelCount + " personel terhubung")).join("\n");
    const detailStatus = c.personnelRecords.available ? "Jumlah dihitung dari relasi department_id yang cocok dengan daftar unit." : "Daftar anggota tidak dapat dibaca oleh akun ini (" + c.personnelRecords.note + "); angka per unit tidak disamakan dengan nol.";
    return metricText(c, "departments", "Unit organisasi") + "\n" + metricText(c, "personnel", "Total personel") + "\n\n" + (list || "Belum ada rincian unit yang dapat dibaca.") + "\n\n" + detailStatus;
  }
  if (/kegiatan|aktivitas|agenda/.test(q)) {
    const list = c.activities.slice(0, 10).map((a) => "- " + a.title + " — " + a.status + "; " + (a.activity_date || "tanggal belum diisi")).join("\n");
    return metricText(c, "activities", "Total kegiatan") + "\nDistribusi status pada catatan terbaru: " + distribution(c.activities) + "\n\nKegiatan terbaru:\n" + (list || "Belum ada catatan kegiatan.");
  }
  if (/laporan|report|temuan|kendala/.test(q)) {
    const list = c.reports.slice(0, 10).map((r) => "- " + r.title + " — " + r.status + "; " + r.category + "; " + r.report_date).join("\n");
    return metricText(c, "reports", "Total laporan") + "\nDistribusi status pada catatan terbaru: " + distribution(c.reports) + "\n\nLaporan terbaru:\n" + (list || "Belum ada catatan laporan.");
  }
  if (/dokumen|berkas|arsip|file/.test(q)) {
    const list = c.documents.slice(0, 12).map((d) => "- " + d.title + " — " + d.category).join("\n");
    return metricText(c, "documents", "Total dokumen") + "\n\nMetadata dokumen terbaru:\n" + (list || "Belum ada metadata dokumen.") + "\n\nIsi file belum diekstrak untuk pencarian.";
  }
  if (/academy|pelatihan|training|pendidikan/.test(q)) {
    return metricText(c, "trainings", "Program pelatihan") + "\n\nData peserta, evaluasi, dan sertifikat belum dapat disimpulkan dari sumber yang tersedia. Modul Academy masih perlu perbaikan relasi/skema untuk analisis peserta.";
  }
  if (/ringkas|ringkasan|overview|dashboard|ikhtisar|kondisi|status keseluruhan|berapa|jumlah|total/.test(q)) {
    return [
      "Ringkasan BSNPG ONE berdasarkan data yang bisa diakses akun ini:",
      metricText(c, "personnel", "Personel"), metricText(c, "departments", "Unit organisasi"),
      metricText(c, "activities", "Kegiatan"), metricText(c, "reports", "Laporan"),
      metricText(c, "documents", "Dokumen"), metricText(c, "trainings", "Program Academy"),
      "", "Status kegiatan terbaru: " + distribution(c.activities),
      "Status laporan terbaru: " + distribution(c.reports),
      "", "Portal Saksi masih berupa data simulasi lokal.",
    ].join("\n");
  }
  return "Asisten Data aktif dan terhubung ke snapshot Supabase akun ini. Anda bisa bertanya:\n\n- Berapa jumlah personel dan unit organisasi?\n- Tampilkan kegiatan terbaru dan statusnya.\n- Ringkas laporan yang masih perlu ditinjau.\n- Dokumen apa saja yang terdaftar?\n- Apa yang dibutuhkan agar pemantauan saksi/TPS menjadi riil?\n\nUntuk percakapan generatif bebas, tambahkan OPENROUTER_API_KEY sebagai secret pada Railway. Jangan membagikan kunci API di chat.";
}

function needsLiveDatabaseData(question: string) {
  const q = question.toLocaleLowerCase("id-ID");
  const explicitlyInternal = /\b(database|supabase|snapshot|di aplikasi|di sistem|data yang tersimpan|yang terdaftar|yang tercatat|data internal|di portal|di bsnpg one)\b/i.test(q);
  const operationalAction = /\b(berapa|hitung|ringkas|tampilkan|daftar|cek|analisis|bandingkan|rekap|monitor|pantau)\b/i.test(q);
  const operationalSubject = /\b(personel|anggota|pengurus internal|kegiatan|aktivitas|agenda|laporan|dokumen|arsip|berkas|pelatihan|academy|saksi|tps|check.?in|penugasan|penempatan|unit organisasi|biro)\b/i.test(q);
  return explicitlyInternal || (operationalAction && operationalSubject);
}

function needsPublicWebSearch(question: string) {
  return /\b(siapa|profil|biografi|riwayat|tokoh|figur|politisi|jabatan|ketua umum|ketua bsnpg|struktur|kepengurusan|tugas|fungsi|peran|mandat|apa itu|jelaskan tentang|sejarah|asal usul|latar belakang|dasar hukum|tugas dan fungsi|ad\s*\/?\s*art|peraturan|regulasi|undang.?undang|putusan|pasal|berita|terbaru|terkini|hari ini|sekarang|saat ini|kapan|dimana|di mana|hasil pemilu|hasil pilkada)\b/i.test(question);
}

function buildOrganizationKnowledge() {
  const bureaus = organizationBureaus.map((bureau) => "- " + bureau.name + ": " + bureau.sections.join("; ")).join("\n");
  return [
    "IDENTITAS ORGANISASI",
    "BSNPG adalah singkatan dari Badan Saksi Nasional Partai Golkar. Jangan menyamakan BSNPG (organisasi) dengan BSNPG ONE (aplikasi).",
    "",
    "AMPI DAN PARTAI GOLKAR — FAKTA YANG HARUS DIJAGA",
    "AMPI adalah singkatan tepat dari Angkatan Muda Pembaharuan Indonesia. Jangan pernah mengembangkan AMPI menjadi Ampera Muda Partai Golkar, Angkatan Muda Partai Golkar, atau singkatan lain.",
    "AMPG adalah singkatan berbeda, yaitu Angkatan Muda Partai Golkar. AMPI dan AMPG adalah dua organisasi berbeda; jangan tertukar walaupun keduanya berhubungan dengan Partai Golkar.",
    "Menurut Hasil-hasil Musyawarah Nasional XI Partai Golkar Tahun 2024, BAB XVII Hubungan dan Kerjasama, Pasal 35 ayat (3) dan (4), Partai Golkar memiliki hubungan dan menjalin kerja sama dengan organisasi kemasyarakatan yang didirikannya, dan AMPI disebut secara eksplisit sebagai salah satu organisasi tersebut.",
    "Untuk menjelaskan hubungan formal AMPI dengan Partai Golkar, gunakan rumusan dokumen: organisasi kemasyarakatan yang didirikan Partai Golkar dan memiliki hubungan/kerja sama dengan Partai Golkar. Jangan otomatis menyebut AMPI sebagai unit yang berada di bawah komando atau hierarki struktural partai, atau menyebutnya organisasi sayap, kecuali ada aturan resmi lain yang secara eksplisit menyatakan hal tersebut.",
    "Rujukan utama: Hasil-hasil Munas XI Partai Golkar 2024, Pasal 35 ayat (3)-(4), https://dpppartaigolkarofficial.com/wp-content/uploads/2025/10/Hasil-MUNAS-XI-Partai-GOLKAR-Fix.pdf. Situs AMPI juga menuliskan kepanjangan Angkatan Muda Pembaharuan Indonesia: https://www.ampidigital.id/.",
    "Dalam konteks proyek ini, BSNPG ONE adalah platform digital yang sedang dikembangkan untuk mendukung operasional BSNPG DKI Jakarta.",
    "",
    "KONTEKS PLATFORM BSNPG ONE",
    "Modul aplikasi: Command Center, Portal Saksi Lapangan, Personel, Organisasi, BSNPG Academy, Kegiatan, Laporan, Dokumen, dan AI Assistant.",
    "Tujuan produk: membantu pengelolaan data organisasi/personel, koordinasi dan administrasi saksi, pelatihan, kegiatan, laporan, dokumen, dan pemantauan operasional.",
    "Portal Saksi Lapangan saat ini masih berupa simulasi lokal browser. Jangan menyatakan data saksi, penugasan TPS, GPS, check-in, atau hasil pemantauan telah berjalan secara riil.",
    "",
    "KONFIGURASI STRUKTUR DI APLIKASI",
    "Konfigurasi aplikasi memuat " + organizationBureaus.length + " biro dan " + organizationBureaus.reduce((sum, bureau) => sum + bureau.sections.length, 0) + " bagian:",
    bureaus,
    "Unit pendukung tambahan pada konfigurasi: " + additionalOrganizationUnits.join(", ") + ".",
    "Posisi pimpinan yang dikonfigurasi dalam prototipe: " + coreLeadershipPositions.join(", ") + ".",
    "PENTING: daftar ini adalah konfigurasi struktur yang ada di kode aplikasi. Jangan menyebutnya sebagai struktur resmi yang telah disahkan atau masih berlaku tanpa dokumen keputusan organisasi yang menjadi sumber.",
    "",
    "RUJUKAN FORMAL BSNPG",
    "Hasil-hasil Musyawarah Nasional XI Partai Golkar Tahun 2024, Pasal 38 tentang Badan Saksi Nasional, menyebut BSN dibentuk di tingkat DPP, kepengurusan diangkat/diberhentikan DPP, berkoordinasi dengan DPD provinsi dan kabupaten/kota, serta bertugas merekrut, melatih, mengembangkan kapasitas, dan menempatkan saksi; mengamankan hasil perolehan suara; dan membuat sistem kontrol digital hasil perolehan suara. Jangan memperluas mandat di luar rumusan dokumen.",
    "Rujukan dokumen: Hasil-hasil Munas XI Partai Golkar 2024, Pasal 38. https://dpppartaigolkarofficial.com/wp-content/uploads/2025/10/Hasil-MUNAS-XI-Partai-GOLKAR-Fix.pdf.",
    "",
    "BATAS INFORMASI",
    "Nama Ketua/Kepala, nama pengurus aktif, nomor SK, tanggal pembentukan, dasar hukum tambahan, kewenangan formal di luar Pasal 38, dan masa jabatan belum didukung oleh dokumen resmi yang dimuat dalam knowledge base ini.",
    "Jangan mengarang nama pejabat atau nomor/tanggal peraturan. Untuk pertanyaan tentang kewenangan atau dasar hukum formal, jelaskan bahwa dokumen resmi perlu diperiksa.",
  ].join("\n");
}

function buildAssistantInstructions(context: AssistantContext | null, webSearchEnabled: boolean) {
  const common = [
    "Anda adalah BSNPG AI, asisten pengetahuan dan operasional untuk Badan Saksi Nasional Partai Golkar (BSNPG) dan platform BSNPG ONE DKI Jakarta.",
    "Selalu jawab dalam Bahasa Indonesia yang alami, profesional, langsung menjawab pertanyaan, dan tidak kaku.",
    "Bedakan dengan jelas BSNPG (organisasi) dan BSNPG ONE (platform digital). Jika pengguna bertanya apa itu BSNPG atau jelaskan tentang BSNPG, jawab tentang organisasi BSNPG terlebih dahulu; jangan mengubahnya menjadi laporan snapshot database.",
    "Untuk pertanyaan umum, penjelasan konsep, penyusunan tulisan, ide, atau pembahasan organisasi, gunakan pengetahuan model ditambah knowledge base di bawah. Jangan membahas metrik database kecuali diminta.",
    "Jangan langsung menolak pertanyaan tentang tokoh, jabatan publik, sejarah, aturan, atau fakta organisasi hanya karena tidak ada di database internal. Jika pencarian web aktif, cari terlebih dahulu dan gunakan sumber yang ditemukan. Jika tetap tidak ditemukan, jelaskan batas verifikasinya.",
    "Untuk fakta publik, prioritaskan situs resmi Partai Golkar, dokumen AD/ART dan hasil Munas, lembaga pemerintah, KPU, DPR/MPR, serta media kredibel. Bedakan tanggal kejadian dan tanggal publikasi. Jangan menyatakan jabatan masih berlaku hanya berdasarkan berita lama.",
    "Jawab secara proporsional: pertanyaan sederhana cukup 1-3 paragraf; gunakan judul dan bullet hanya bila membantu. Hindari disclaimer yang tidak relevan.",
    "Gunakan Markdown standar yang valid untuk penekanan, judul, daftar, tautan, dan tabel. Jangan mengirim tag HTML seperti <br>, <p>, atau <div>. Jika membuat tabel, setiap baris tabel harus berada di baris tersendiri dengan baris pemisah Markdown; jangan meratakan seluruh tabel menjadi satu paragraf. Bila tabel tidak sederhana, gunakan daftar.",
    "Jangan salah mengembangkan singkatan organisasi. AMPI selalu berarti Angkatan Muda Pembaharuan Indonesia; AMPG berarti Angkatan Muda Partai Golkar. Keduanya berbeda. Saat ditanya AMPI dan Golkar, gunakan Pasal 35 ayat (3)-(4) Hasil Munas XI 2024: AMPI termasuk organisasi kemasyarakatan yang didirikan Partai Golkar dan hubungan yang disebut adalah hubungan serta kerja sama. Jangan menambahkan klaim hierarki/komando yang tidak tertulis dalam pasal tersebut.",
    "Jangan tampilkan email, nomor telepon, ID internal, atau data pribadi. Jangan mengaku telah mengubah, menghapus, mengirim, menyetujui, atau membuat catatan.",
    "Pisahkan fakta dari web publik, database internal, konfigurasi prototipe aplikasi, dan saran. Jangan mengklaim sebagai juru bicara resmi partai.",
    "Jika browser search digunakan, pertahankan penanda sitasi yang dihasilkan alat dan tambahkan bagian Sumber berisi tautan Markdown langsung hanya untuk halaman yang benar-benar ditemukan. Jangan membuat URL atau sumber sendiri.",
    "Untuk profil seseorang, berikan identifikasi singkat dan rekam jejak publik yang dapat diverifikasi, lengkap dengan periode/tanggal sumber. Jangan hanya menjawab bahwa nama tidak ada di knowledge base.",
    "Untuk uraian BSNPG, utamakan ketentuan formal dalam dokumen Partai Golkar. Jangan mengarang rincian fungsi dari pengetahuan umum jika aturan resmi menyebut fungsi yang berbeda.",
    "Struktur biro/bagian dalam source code BSNPG ONE hanyalah konfigurasi prototipe. Jangan menyebutnya struktur resmi tanpa SK atau dokumen pengesahan organisasi.",
    "",
    "KNOWLEDGE BASE BSNPG:",
    buildOrganizationKnowledge(),
  ];
  if (webSearchEnabled) {
    common.push(
      "",
      "PENCARIAN PUBLIK AKTIF: Gunakan browser_search untuk menemukan informasi yang relevan sebelum menjawab. Jangan mengandalkan ingatan model saja. Untuk tokoh, cari rekam jejak lintas waktu dan verifikasi jabatan saat ini. Untuk organisasi/aturan, cari dokumen primer resmi terlebih dahulu. Untuk pertanyaan AMPI/AMPG, pastikan ejaan dan kepanjangan dari situs resmi masing-masing dan periksa AD/ART atau hasil Munas Partai Golkar; jangan tertukar antara AMPI dan AMPG.",
      "Jika hasil search saling bertentangan, jelaskan perbedaan tanggal dan sumber. Jangan gabungkan dua orang dengan nama mirip.",
      "Akhiri dengan bagian Sumber berisi 2-4 tautan Markdown langsung ke halaman yang benar-benar ditemukan. Jangan membuat tautan atau judul sumber sendiri."
    );
  }
  if (!context) {
    common.push("", webSearchEnabled
      ? "MODE JAWABAN: pertanyaan fakta publik/pengetahuan organisasi. Tidak ada snapshot Supabase; jawab dari hasil browser_search dan knowledge base."
      : "MODE JAWABAN: pertanyaan umum/pengetahuan organisasi. Tidak ada snapshot Supabase yang dilampirkan untuk pertanyaan ini. Jangan menyebut angka database.");
  } else {
    common.push(
      "",
      "MODE JAWABAN: pertanyaan tentang data atau kondisi operasional BSNPG ONE.",
      "Untuk angka, status, daftar, dan kondisi terkini aplikasi, gunakan snapshot Supabase berikut sebagai sumber fakta. Jangan mengarang dan jangan menyamakan data yang tidak dapat diakses dengan nol.",
      "Snapshot sengaja tidak menyertakan nama, jabatan individu, nomor kontak, atau email personel. Jangan menebak nama Ketua/pimpinan. Jika daftar personel dibatasi RLS, jelaskan secara eksplisit.",
      "SNAPSHOT SUPABASE TERKINI:",
      JSON.stringify(context)
    );
  }
  return common.join("\n");
}


function geminiOutputText(payload: unknown) {
  if (!payload || typeof payload !== "object") return "";
  const response = payload as {
    candidates?: { content?: { parts?: { text?: unknown }[] } }[];
  };
  const parts = response.candidates?.[0]?.content?.parts ?? [];
  return parts
    .filter((part) => typeof part.text === "string")
    .map((part) => part.text as string)
    .join("\n")
    .trim();
}

function buildGeminiFreeTierInstructions() {
  return [
    "Anda adalah asisten umum BSNPG ONE. Jawab dalam Bahasa Indonesia yang jelas, natural, profesional, dan langsung menjawab.",
    "Anda sedang berjalan sebagai provider cadangan Gemini Free. Tidak ada Google Search, browsing langsung, atau snapshot database internal pada permintaan ini.",
    "Anda boleh menjawab pengetahuan umum dan informasi stabil. Untuk profil/jabatan terkini, berita terbaru, tanggal terbaru, atau regulasi yang berubah, jangan mengaku telah memverifikasi secara live; jelaskan bahwa sumber terkini perlu dicek.",
    "Jangan membuat sitasi, judul berita, nomor keputusan, URL, atau sumber yang tidak benar-benar Anda miliki. Jangan menebak nama pejabat atau jabatan yang masih berlaku.",
    "Konteks publik minimal: BSNPG adalah Badan Saksi Nasional Partai Golkar. Hasil Munas XI Partai Golkar 2024 Pasal 38 mengatur BSN pada tingkat DPP dan fungsi perekrutan, pelatihan, pengembangan kapasitas serta penempatan saksi; pengamanan hasil perolehan suara; dan sistem kontrol digital hasil perolehan suara.",
    "AMPI berarti Angkatan Muda Pembaharuan Indonesia, bukan Ampera Muda Partai Golkar dan bukan Angkatan Muda Partai Golkar. AMPG adalah singkatan berbeda dari Angkatan Muda Partai Golkar. Menurut Hasil Munas XI 2024 Pasal 35 ayat (3)-(4), AMPI adalah organisasi kemasyarakatan yang didirikan Partai Golkar dan memiliki hubungan serta kerja sama dengan Partai Golkar. Jangan mengarang hubungan hierarkis di luar teks aturan.",
    "Jangan meminta atau menampilkan data rahasia, nomor identitas, nomor telepon, email, kata sandi, atau data internal organisasi.",
    "Jawaban sederhana cukup 1 sampai 4 paragraf atau daftar singkat bila membantu.",
  ].join("\n");
}

async function callGeminiFreeTier(apiKey: string, model: string, question: string) {
  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent",
    {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: buildGeminiFreeTierInstructions() }],
        },
        contents: [{
          role: "user",
          parts: [{ text: question.slice(0, 1800) }],
        }],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 900,
        },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(45000),
    }
  );

  const payload: unknown = await response.json().catch(() => null);
  return {
    response,
    reply: response.ok ? geminiOutputText(payload) : "",
    payload,
  };
}


async function callOpenRouterFree(
  apiKey: string,
  model: string,
  systemPrompt: string,
  messages: ChatMessage[]
) {
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + apiKey,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://bsnpg-one-production.up.railway.app",
      "X-Title": "BSNPG ONE",
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "system", content: systemPrompt }, ...messages],
      temperature: 0.4,
      max_tokens: 900,
      stream: false,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(45000),
  });
  const payload: unknown = await response.json().catch(() => null);
  return { response, reply: response.ok ? outputText(payload) : "" };
}

function outputText(payload: unknown) {
  if (!payload || typeof payload !== "object") return "";
  const response = payload as {
    choices?: { message?: { content?: unknown } }[];
  };
  const content = response.choices?.[0]?.message?.content;
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) {
    return content
      .filter((part): part is { type?: string; text: string } =>
        Boolean(part && typeof part === "object" && typeof (part as { text?: unknown }).text === "string"))
      .map((part) => part.text)
      .join("\n")
      .trim();
  }
  return "";
}

const demoRateBuckets = new Map<string, { startedAt: number; requests: number }>();
const DEMO_RATE_WINDOW_MS = 5 * 60 * 1000;
const DEMO_RATE_MAX_REQUESTS = 10;

function allowDemoRequest(ipAddress: string) {
  const now = Date.now();
  const current = demoRateBuckets.get(ipAddress);
  if (!current || now - current.startedAt >= DEMO_RATE_WINDOW_MS) {
    demoRateBuckets.set(ipAddress, { startedAt: now, requests: 1 });
    return true;
  }
  if (current.requests >= DEMO_RATE_MAX_REQUESTS) return false;
  current.requests += 1;
  if (demoRateBuckets.size > 2000) {
    for (const [key, bucket] of demoRateBuckets) {
      if (now - bucket.startedAt >= DEMO_RATE_WINDOW_MS) demoRateBuckets.delete(key);
    }
  }
  return true;
}

function demoDataAnswer(question: string) {
  const q = question.toLocaleLowerCase("id-ID");
  const countBy = (rows: Array<{ status: string }>) => {
    const values = new Map<string, number>();
    rows.forEach((row) => values.set(row.status, (values.get(row.status) ?? 0) + 1));
    return [...values.entries()].map(([label, count]) => label + ": " + count).join(", ");
  };

  if (/saksi|tps|check.?in|penugasan|petugas lapangan/.test(q)) {
    const byCity = [...new Set(demoWitnesses.map((row) => row.city))].map((city) => {
      const rows = demoWitnesses.filter((row) => row.city === city);
      return "- " + city + ": " + rows.length + " profil, " +
        rows.filter((row) => row.status === "Aktif di TPS").length + " check-in aktif";
    }).join("\\n");
    const active = demoWitnesses.filter((row) => row.status === "Aktif di TPS").length;
    const assigned = demoWitnesses.filter((row) => ["Ditugaskan","Belum check-in","Aktif di TPS","Selesai"].includes(row.status)).length;
    const open = demoFieldReports.filter((row) => row.status !== "Selesai").length;
    return [
      "RINGKASAN DATA SAKSI DEMO",
      "Total profil saksi: " + demoWitnesses.length,
      "Distribusi status: " + countBy(demoWitnesses),
      "Sudah memiliki status penugasan: " + assigned,
      "Check-in aktif: " + active,
      "Laporan belum selesai: " + open + " dari " + demoFieldReports.length,
      "",
      "Sebaran profil per wilayah:",
      byCity,
      "",
      "Seluruh ID TPS menggunakan awalan DEMO dan merupakan data sintetis. Angka ini tidak menggambarkan penugasan resmi."
    ].join("\\n");
  }
  if (/personel|pengurus|anggota|pegawai/.test(q)) {
    const byUnit = organizationBureaus.map((bureau) => "- " + bureau.name + ": " + demoPersonel.filter((person) => person.unit === bureau.name).length + " profil").join("\\n");
    return [
      "RINGKASAN DIREKTORI PERSONEL DEMO",
      "Total profil: " + demoPersonel.length,
      "Distribusi status: " + countBy(demoPersonel),
      "Unit terwakili: " + organizationBureaus.length + " biro dan " + organizationBureaus.reduce((sum,bureau)=>sum+bureau.sections.length,0) + " bagian.",
      "",
      "Distribusi profil per biro:",
      byUnit,
      "",
      "Nama dan kontak personel pada akun uji adalah sintetis; email menggunakan domain example.test dan nomor telepon dimasking."
    ].join("\\n");
  }
  if (/organisasi|struktur|unit|biro|departemen/.test(q)) {
    return [
      "RINGKASAN STRUKTUR ORGANISASI DEMO",
      "Biro: " + organizationBureaus.length,
      "Bagian: " + organizationBureaus.reduce((sum,bureau)=>sum+bureau.sections.length,0),
      "Posisi kepemimpinan inti pada konfigurasi: " + coreLeadershipPositions.length,
      "Unit tambahan: " + additionalOrganizationUnits.length,
      "Profil personel contoh: " + demoPersonel.length,
      "",
      ...organizationBureaus.map((bureau,index)=>(index+1)+". "+bureau.name+" — "+bureau.sections.length+" bagian, "+demoPersonel.filter(person=>person.unit===bureau.name).length+" profil sintetis"),
      "",
      "Konfigurasi ini merupakan struktur prototipe yang perlu dicocokkan dengan SK organisasi sebelum dipakai sebagai struktur resmi."
    ].join("\\n");
  }
  if (/kegiatan|aktivitas|agenda/.test(q)) {
    return [
      "RINGKASAN KEGIATAN DEMO",
      "Total kegiatan: " + demoActivities.length,
      "Distribusi status: " + countBy(demoActivities),
      "",
      "Kegiatan terbaru dalam dataset:",
      ...demoActivities.slice(0,8).map((item)=>"- "+item.title+" · "+item.date+" · "+item.location+" · "+item.status),
      "",
      "Seluruh agenda ini merupakan skenario simulasi."
    ].join("\\n");
  }
  if (/laporan|report|temuan|kendala/.test(q)) {
    const open = demoFieldReports.filter((row) => row.status !== "Selesai").length;
    const priorities = ["Mendesak","Tinggi","Sedang","Rendah"].map((priority) =>
      priority + ": " + demoFieldReports.filter((row) => row.priority === priority).length
    ).join(", ");
    return [
      "RINGKASAN LAPORAN DEMO",
      "Laporan lapangan: " + demoFieldReports.length + " (" + open + " belum selesai).",
      "Distribusi status: " + countBy(demoFieldReports),
      "Distribusi prioritas: " + priorities,
      "Laporan administrasi: " + demoReports.length,
      "",
      "Beberapa kategori: " + [...new Set(demoFieldReports.map((row)=>row.category))].join(", "),
      "Semua deskripsi dan lampiran adalah contoh untuk pengujian alur penanganan."
    ].join("\\n");
  }
  if (/academy|pelatihan|training|kelas|peserta/.test(q)) {
    return [
      "RINGKASAN BSNPG ACADEMY DEMO",
      "Program: " + demoTrainingPrograms.length,
      "Total kapasitas peserta: " + demoTrainingPrograms.reduce((sum,program)=>sum+program.people,0),
      "Distribusi status: " + countBy(demoTrainingPrograms),
      "",
      ...demoTrainingPrograms.slice(0,8).map((program)=>"- "+program.title+" · "+program.date+" · "+program.people+" peserta · "+program.progress+"% · "+program.status),
      "",
      "Jadwal, kuota, dan progres adalah angka simulasi."
    ].join("\\n");
  }
  if (/dokumen|arsip|file/.test(q)) {
    return [
      "RINGKASAN REPOSITORI DOKUMEN DEMO",
      "Dokumen contoh: " + demoDocuments.length,
      "Kategori: " + [...new Set(demoDocuments.map((document)=>document.category))].join(", "),
      "Dokumen hanya berupa metadata dan file teks demo yang dibuat saat diunduh; bukan arsip resmi."
    ].join("\\n");
  }
  return "Akun uji memiliki dataset sintetis: " + demoPersonel.length + " personel, " +
    demoWitnesses.length + " profil saksi, " + demoFieldReports.length + " laporan lapangan, " +
    demoActivities.length + " kegiatan, " + demoTrainingPrograms.length + " program Academy, dan " +
    demoDocuments.length + " dokumen contoh. Tanyakan salah satu modul untuk melihat rincian statistik.";
}

export async function GET() {
  try {
    const claims = await getVerifiedClaims();
    if (!claims?.sub) return NextResponse.json({ error: "Sesi login diperlukan." }, { status: 401 });
    const provider = process.env.GROQ_API_KEY
      ? "groq"
      : process.env.GEMINI_API_KEY
        ? "gemini"
        : process.env.OPENROUTER_API_KEY
          ? "openrouter"
          : "data";
    const active = provider !== "data";
    const model = provider === "groq"
      ? (process.env.GROQ_MODEL || "openai/gpt-oss-120b")
      : provider === "gemini"
        ? (process.env.GEMINI_MODEL || "gemini-3.8-flash")
        : provider === "openrouter"
          ? (process.env.OPENROUTER_MODEL || "google/gemma-4-26b-a4b-it:free")
          : null;
    return NextResponse.json({
      authenticated: true,
      engine: active ? "generative" : "data",
      provider,
      model,
      message: provider === "groq"
        ? "Groq GPT-OSS tersedia; Gemini siap sebagai fallback untuk pertanyaan umum."
        : provider === "gemini"
          ? "Gemini 3.6 Flash tersedia sebagai provider cadangan."
          : provider === "openrouter"
            ? "OpenRouter tersedia sebagai fallback."
            : "Asisten Data aktif; API AI belum dikonfigurasi.",
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Status AI Assistant tidak dapat diperiksa." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const claims = await getVerifiedClaims();
    if (!claims?.sub) return NextResponse.json({ error: "Sesi login berakhir. Masuk kembali." }, { status: 401 });
    const isDemoSession = claims.demo === true;
    if (isDemoSession) {
      const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
      const ipAddress = forwardedFor || request.headers.get("x-real-ip") || "demo-unknown-ip";
      if (!allowDemoRequest(ipAddress)) {
        return NextResponse.json(
          { error: "Batas akun uji tercapai. Maksimal 10 pertanyaan setiap 5 menit per jaringan." },
          { status: 429, headers: { "Retry-After": "300", "Cache-Control": "no-store" } }
        );
      }
    }
    const db = isDemoSession ? null : await createClient();

    let body: { messages?: unknown };
    try { body = await request.json(); } catch {
      return NextResponse.json({ error: "Format pesan tidak valid." }, { status: 400 });
    }
    if (!Array.isArray(body.messages)) return NextResponse.json({ error: "Pesan tidak ditemukan." }, { status: 400 });

    const messages = body.messages.filter((item): item is ChatMessage =>
      Boolean(item && typeof item === "object" &&
        ((item as ChatMessage).role === "user" || (item as ChatMessage).role === "assistant") &&
        typeof (item as ChatMessage).content === "string")
    ).slice(-6).map((item) => ({
      role: item.role,
      content: item.content.trim().slice(0, 1000),
    })).filter((item) => item.content.length > 0);

    const latest = [...messages].reverse().find((item) => item.role === "user");
    if (!latest) return NextResponse.json({ error: "Tulis pertanyaan terlebih dahulu." }, { status: 400 });

    const groqApiKey = process.env.GROQ_API_KEY;
    const geminiApiKey = process.env.GEMINI_API_KEY;
    const openRouterApiKey = process.env.OPENROUTER_API_KEY;
    const usesDatabase = needsLiveDatabaseData(latest.content);
    const provider = groqApiKey
      ? "groq"
      : !usesDatabase && geminiApiKey
        ? "gemini"
        : openRouterApiKey
          ? "openrouter"
          : "data";
    const apiKey = provider === "groq"
      ? groqApiKey
      : provider === "gemini"
        ? geminiApiKey
        : openRouterApiKey;
    const webSearchEnabled = !isDemoSession && provider === "groq" && needsPublicWebSearch(latest.content);
    if (isDemoSession && usesDatabase) {
      return NextResponse.json({
        reply: demoDataAnswer(latest.content),
        engine: "data",
        provider: "data",
        sourceNote: "Jawaban berdasarkan dataset sintetis BSNPG ONE. Tidak ada data Supabase atau identitas personel nyata yang dibaca.",
        contextUpdatedAt: null,
      }, { headers: { "Cache-Control": "no-store" } });
    }
    const context = usesDatabase && db ? await loadContext(db) : null;
    if (!apiKey) {
      const reply = context
        ? dataAnswer(latest.content, context)
        : "BSNPG adalah singkatan dari Badan Saksi Nasional Partai Golkar. Dalam konteks proyek ini, BSNPG ONE merupakan platform digital untuk mendukung pengelolaan organisasi dan operasional saksi BSNPG DKI Jakarta. Rincian dasar hukum, kewenangan formal, dan nama pengurus aktif harus merujuk pada dokumen resmi organisasi.";
      return NextResponse.json({
        reply,
        engine: "data",
        sourceNote: context ? "Jawaban berdasarkan data Supabase yang dapat diakses akun ini." : "Jawaban berdasarkan knowledge base aplikasi.",
        contextUpdatedAt: context?.capturedAt ?? null,
      }, { headers: { "Cache-Control": "no-store" } });
    }

    if (provider === "gemini" && geminiApiKey) {
      const geminiModel = process.env.GEMINI_MODEL || "gemini-3.8-flash";
      const gemini = await callGeminiFreeTier(geminiApiKey, geminiModel, latest.content);
      if (!gemini.response.ok) {
        if (openRouterApiKey) {
          const openRouterModel = process.env.OPENROUTER_MODEL || "google/gemma-4-26b-a4b-it:free";
          const openRouterPrompt = buildAssistantInstructions(null, false) +
            "\n\nMODE CADANGAN: tidak ada pencarian web langsung. Untuk fakta publik terkini, nyatakan bahwa data belum diverifikasi secara live.";
          const openRouter = await callOpenRouterFree(openRouterApiKey, openRouterModel, openRouterPrompt, [latest]);
          if (openRouter.response.ok && openRouter.reply) {
            return NextResponse.json({
              reply: openRouter.reply,
              engine: "generative",
              provider: "openrouter",
              model: openRouterModel,
              fallbackUsed: true,
              webSearch: false,
              sourceNote: "Gemini Free tidak tersedia; OpenRouter menjawab pertanyaan terakhir tanpa pencarian web langsung.",
              contextUpdatedAt: null,
            }, { headers: { "Cache-Control": "no-store" } });
          }
        }
        const errorStatus = gemini.response.status;
        const errorMessage = errorStatus === 429
          ? "Kuota Gemini Free tercapai dan provider cadangan tidak tersedia. Coba lagi nanti."
          : errorStatus === 401 || errorStatus === 403
            ? "GEMINI_API_KEY tidak valid atau tidak memiliki akses ke Gemini API."
            : "Gemini gagal memproses pertanyaan dan provider cadangan tidak tersedia.";
        return NextResponse.json({ error: errorMessage }, { status: errorStatus === 429 ? 429 : 503 });
      }
      if (!gemini.reply) return NextResponse.json({ error: "Gemini tidak mengembalikan teks jawaban." }, { status: 502 });
      return NextResponse.json({
        reply: gemini.reply,
        engine: "generative",
        provider: "gemini",
        model: geminiModel,
        fallbackUsed: false,
        webSearch: false,
        sourceNote: "Gemini Free menjawab hanya dari pertanyaan terakhir dan pengetahuan model; tidak ada pencarian web atau snapshot internal. Jangan gunakan untuk data rahasia.",
        contextUpdatedAt: null,
      }, { headers: { "Cache-Control": "no-store" } });
    }

    const isGroq = provider === "groq";
    const model = isGroq
      ? (process.env.GROQ_MODEL || "openai/gpt-oss-120b")
      : (process.env.OPENROUTER_MODEL || "google/gemma-4-26b-a4b-it:free");
    const baseUrl = isGroq
      ? "https://api.groq.com/openai/v1"
      : "https://openrouter.ai/api/v1";
    const instructions = buildAssistantInstructions(context, webSearchEnabled);
    const compactContext = context ? {
      ...context,
      departments: context.departments.slice(0, 40),
      personnel: context.personnel.slice(0, 160),
      activities: context.activities.slice(0, 8).map((item) => ({
        title: item.title.slice(0, 120), category: item.category,
        activity_date: item.activity_date, status: item.status,
      })),
      reports: context.reports.slice(0, 8).map((item) => ({
        title: item.title.slice(0, 120), category: item.category,
        report_date: item.report_date, status: item.status,
      })),
      documents: context.documents.slice(0, 8).map((item) => ({
        title: item.title.slice(0, 120), category: item.category,
      })),
    } : null;
    const prompt = compactContext
      ? instructions + "\n\nSNAPSHOT OPERASIONAL (dibatasi untuk menjaga privasi dan kuota model):\n" + JSON.stringify(compactContext)
      : instructions;
    const requestBody = {
      model,
      messages: [
        { role: "system", content: prompt },
        ...messages,
      ],
      temperature: 0.4,
      ...(isGroq
        ? {
            max_completion_tokens: webSearchEnabled ? 1500 : 900,
            reasoning_effort: "low",
            reasoning_format: "hidden",
            ...(webSearchEnabled
              ? {
                  tools: [{ type: "browser_search" }],
                  tool_choice: "required",
                }
              : {}),
          }
        : { max_tokens: 900 }),
      stream: false,
    };
    const requestOptions: RequestInit = {
      method: "POST",
      headers: {
        Authorization: "Bearer " + apiKey,
        "Content-Type": "application/json",
        ...(isGroq ? {} : {
          "HTTP-Referer": "https://bsnpg-one-production.up.railway.app",
          "X-Title": "BSNPG ONE",
        }),
      },
      body: JSON.stringify(requestBody),
      cache: "no-store",
      signal: AbortSignal.timeout(60000),
    };
    let response = await fetch(baseUrl + "/chat/completions", requestOptions);
    let usedModel = model;
    const usedProvider = provider;
    let usedFallback = false;
    const usedWebSearch = webSearchEnabled;
    if (isGroq && response.status === 429 && model !== "openai/gpt-oss-20b") {
      const fallbackBody = { ...requestBody, model: "openai/gpt-oss-20b" };
      response = await fetch(baseUrl + "/chat/completions", {
        ...requestOptions,
        body: JSON.stringify(fallbackBody),
        signal: AbortSignal.timeout(45000),
      });
      if (response.ok) {
        usedModel = "openai/gpt-oss-20b";
        usedFallback = true;
      }
    }

    // Gemini Free is a fallback for general questions only. Never send the Supabase snapshot or
    // previous conversation turns to this tier because Google may use free-tier content to improve products.
    if (isGroq && !response.ok && response.status === 429 && !context && geminiApiKey) {
      try {
        const geminiModel = process.env.GEMINI_MODEL || "gemini-3.8-flash";
        const gemini = await callGeminiFreeTier(geminiApiKey, geminiModel, latest.content);
        if (gemini.response.ok && gemini.reply) {
          return NextResponse.json({
            reply: gemini.reply,
            engine: "generative",
            provider: "gemini",
            model: geminiModel,
            fallbackUsed: true,
            webSearch: false,
            sourceNote: "Groq mencapai rate limit. Gemini Free menjawab hanya dari pertanyaan terakhir dan pengetahuan model; tidak ada pencarian web, riwayat chat, atau snapshot internal yang dikirim.",
            contextUpdatedAt: null,
          }, { headers: { "Cache-Control": "no-store" } });
        }
      } catch {
        // Gemini fallback is best-effort; continue to OpenRouter if configured.
      }
    }

    if (isGroq && !response.ok && openRouterApiKey) {
      const openRouterModel = process.env.OPENROUTER_MODEL || "google/gemma-4-26b-a4b-it:free";
      const openRouterPrompt = buildAssistantInstructions(context, false) +
        "\n\nMODE CADANGAN: provider ini tidak melakukan pencarian web langsung. Untuk fakta publik terkini, nyatakan bahwa jawaban belum diverifikasi secara live.";
      const openRouterMessages = context ? messages : [latest];
      const openRouter = await callOpenRouterFree(
        openRouterApiKey,
        openRouterModel,
        context
          ? openRouterPrompt + "\n\nSNAPSHOT OPERASIONAL (metadata terbatas):\n" + JSON.stringify(compactContext)
          : openRouterPrompt,
        openRouterMessages
      );
      if (openRouter.response.ok && openRouter.reply) {
        return NextResponse.json({
          reply: openRouter.reply,
          engine: "generative",
          provider: "openrouter",
          model: openRouterModel,
          fallbackUsed: true,
          webSearch: false,
          sourceNote: context
            ? "Groq mencapai rate limit. OpenRouter menjawab berdasarkan snapshot Supabase terbatas; identitas dan kontak personel tidak dikirim."
            : "Groq/Gemini mencapai limit. OpenRouter menjawab tanpa pencarian web langsung dan hanya menerima pertanyaan terakhir.",
          contextUpdatedAt: context?.capturedAt ?? null,
        }, { headers: { "Cache-Control": "no-store" } });
      }
    }
    if (!response.ok) {
      const failurePayload: unknown = await response.json().catch(() => null);
      const failure = failurePayload && typeof failurePayload === "object"
        ? failurePayload as { error?: { code?: string; type?: string; message?: string } }
        : null;
      const code = failure?.error?.code || failure?.error?.type;
      const providerErrorMessage = failure?.error?.message || "";
      const exhaustedLimit =
        /tokens? per minute|TPM|ITPM|OTPM/i.test(providerErrorMessage) ? "token per menit (TPM)" :
        /tokens? per day|TPD/i.test(providerErrorMessage) ? "token harian (TPD)" :
        /requests? per minute|RPM/i.test(providerErrorMessage) ? "permintaan per menit (RPM)" :
        /requests? per day|RPD/i.test(providerErrorMessage) ? "permintaan harian (RPD)" :
        "rate limit sementara";
      if (response.status === 401 || code === "invalid_api_key") {
        return NextResponse.json({
          error: isGroq
            ? "GROQ_API_KEY tidak valid. Periksa key di Railway Variables."
            : "OPENROUTER_API_KEY tidak valid. Periksa key di Railway Variables.",
        }, { status: 503 });
      }
      if (response.status === 402) {
        return NextResponse.json({
          error: isGroq
            ? "Groq menolak permintaan akun ini. Pastikan akun masih berada di Free Plan dan bukan penggunaan Developer berbayar."
            : "OpenRouter meminta kredit atau model yang dipilih bukan varian gratis.",
        }, { status: 503 });
      }
      if (response.status === 403) {
        return NextResponse.json({
          error: isGroq
            ? "Groq menolak akses model. Periksa akses akun dan nama model GPT-OSS."
            : "OpenRouter menolak permintaan. Periksa status API key dan akses model.",
        }, { status: 503 });
      }
      if (response.status === 429) {
        const retryAfter = response.headers.get("retry-after");
        const retryMessage = retryAfter
          ? " Coba lagi dalam " + retryAfter + " detik."
          : " Periksa batas permintaan/token pada dashboard provider.";
        return NextResponse.json({
          error: isGroq
            ? "Batas " + exhaustedLimit + " Groq tercapai pada model utama dan cadangan. " + retryMessage
            : "Batas penggunaan model gratis OpenRouter tercapai." + retryMessage,
        }, { status: 429 });
      }
      const providerName = usedProvider === "groq" ? "Groq" : "OpenRouter";
      return NextResponse.json({
        error: providerName + " gagal memproses permintaan. Coba lagi atau periksa log provider.",
      }, { status: 502 });
    }

    const result = await response.json();
    const reply = outputText(result);
    if (!reply) return NextResponse.json({ error: "Model AI tidak mengembalikan teks jawaban." }, { status: 502 });
    return NextResponse.json({
      reply, engine: "generative", provider: usedProvider, model: usedModel,
      fallbackUsed: usedFallback, webSearch: usedWebSearch,
      sourceNote: context
        ? (usedProvider === "groq"
            ? "Groq GPT-OSS menjawab berdasarkan snapshot Supabase terbatas dan knowledge base BSNPG; identitas serta kontak personel tidak dikirim."
            : "OpenRouter menjawab berdasarkan snapshot Supabase terbatas dan knowledge base BSNPG; identitas serta kontak personel tidak dikirim.")
        : (usedProvider === "groq"
            ? "Groq GPT-OSS menjawab berdasarkan knowledge base BSNPG dan pengetahuan model."
            : "OpenRouter menjawab berdasarkan knowledge base BSNPG dan pengetahuan model."),
      contextUpdatedAt: context?.capturedAt ?? null,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return NextResponse.json({
      error: timedOut ? "Respons AI melewati batas waktu. Coba lagi." : "Ada kendala saat memproses pesan. Coba lagi.",
    }, { status: 500 });
  }
}
