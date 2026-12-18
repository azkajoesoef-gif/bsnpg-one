# BSNPG ONE — Operational Workflow & Screen Wireframes

**Status:** Rancangan operasional untuk review internal  
**Berlaku untuk:** BSNPG DKI Jakarta  
**Basis struktur:** Struktur yang sudah ada pada aplikasi; tidak membentuk atau mengubah struktur organisasi  
**Fase teknis:** Prototipe/demo terlebih dahulu; integrasi Supabase tetap ditunda  
**Tujuan:** Menyamakan alur kerja organisasi, tanggung jawab, navigasi, dan perilaku setiap workspace sebelum perubahan fitur dilakukan.

---

## 1. Keputusan produk yang menjadi batas rancangan

1. BSNPG ONE mengelola seluruh operasional internal BSNPG DKI Jakarta.
2. Fungsi inti tetap mengikuti tiga mandat BSNPG: pengelolaan saksi, pengamanan hasil suara, dan sistem kontrol digital hasil pemilu.
3. Struktur organisasi menggunakan struktur yang sudah ada. Tidak menambah, menghapus, mengganti nama, atau menggeser unit secara sepihak melalui desain aplikasi.
4. Pengamanan Suara menjadi workspace operasional tersendiri yang menghubungkan fungsi Data dan Informasi, Organisasi, Kajian Strategis dan Teritorial, Hukum dan Advokasi, serta Portal Saksi. Workspace bukan biro atau unit struktural baru.
5. Command Center adalah ringkasan dan titik kendali. Tindakan pengelolaan tetap dilakukan pada modul pemilik data.
6. Portal Saksi adalah workspace mobile-first untuk pengguna lapangan, bukan dashboard administrasi.
7. Data demo dan data operasional harus selalu dibedakan. Tidak ada angka simulasi yang ditampilkan sebagai angka aktual.
8. Integrasi Supabase, perubahan skema, RLS, autentikasi, Storage, secrets, dan provider AI tidak termasuk dalam tahap wireframe ini.

## 2. Struktur organisasi yang harus dipertahankan

Mengacu pada konfigurasi struktur yang sudah ada di aplikasi (lib/organization-structure.ts).

### Posisi pimpinan
- Kepala
- Sekretaris
- Wakil Sekretaris
- Bendahara
- Wakil Bendahara

### Biro dan bagian
1. **Biro Organisasi**
   - Bagian Hubungan Antar Lembaga
   - Bagian Pembinaan, Evaluasi dan Pengembangan Saksi
2. **Biro Data dan Informasi**
   - Bagian Rekrutmen, Seleksi dan Pengelolaan Database Saksi
   - Bagian Perencanaan dan Penempatan Saksi
3. **Biro Pengembangan SDM**
   - Bagian Pendidikan dan Pelatihan Saksi
   - Bagian Pengembangan Jaringan Pemilih
4. **Biro Kajian Strategis dan Teritorial Pemilu**
   - Bagian Kajian Strategis dan Teritorial Pemilu Nasional dan PILPRES (dan Luar Negeri Khusus DAPIL Jakarta II)
   - Bagian Kajian Strategis dan Teritorial PILKADA dan PILEG Daerah
5. **Biro Humas dan Multimedia**
   - Bagian Produksi Multimedia dan Dokumentasi
   - Bagian Media Sosial dan Penggalangan Opini
6. **Biro Hukum dan Advokasi Pemilu**
   - Bagian Perundangan dan Penyelesaian Sengketa Pemilu
   - Bagian Sosialisasi Perlindungan dan Advokasi Pemilu

### Unit tambahan yang sudah ada
- Koordinator Sekretariat

Rancangan ini mempertahankan nama dan relasi yang sudah ada. Pengaturan jabatan personal, pejabat yang menjabat, garis komando formal, serta perubahan struktur tetap mengikuti dokumen/keputusan organisasi yang berlaku. Aplikasi tidak boleh mengarang nama pejabat atau mengesahkan perubahan struktur melalui operasi demo.

---

## 3. Prinsip navigasi dan konteks global

### Navigasi yang diusulkan

Sidebar mempertahankan modul yang sudah ada, dengan pengelompokan berbasis pekerjaan agar lebih mudah dipahami.

| Kelompok | Menu | Keterangan |
|---|---|---|
| KENDALI | Command Center | Ringkasan organisasi dan operasi |
| OPERASIONAL LAPANGAN | Portal Saksi | Workspace saksi |
| ORGANISASI | Organisasi, Personel, BSNPG Academy, Kegiatan | Tata kelola, sumber daya, kegiatan, pembekalan |
| OPERASIONAL PEMILU | Pengamanan Suara | Workspace hasil pemilu dan pengawasan dokumen internal |
| DATA & ADMINISTRASI | Pusat Input Data, Laporan, Dokumen | Pintu input, tindak lanjut, dan arsip |
| ANALISIS | Asisten AI | Pencarian dan analisis berbasis akses |

Peta TPS ditempatkan sebagai tab atau halaman anak di dalam Pengamanan Suara, bukan sumber data terpisah. Modul yang belum dibangun harus diberi penanda "Rancangan" atau tidak ditampilkan sebagai fitur aktif sampai benar-benar tersedia.

### Konteks global pada topbar

- Breadcrumb dan nama workspace.
- Mode: MODE SIMULASI atau MODE TERINTEGRASI.
- Konteks kerja: Operasional Organisasi atau Periode Pemilihan.
- Pemilih jenis dan periode pemilihan hanya muncul ketika konteks periode pemilihan dipilih.
- Filter wilayah hanya muncul pada workspace yang memiliki data wilayah.
- Akun pengguna dan keluar.

Filter global tidak boleh mengubah konteks diam-diam. Pilihan jenis/periode pemilihan harus terlihat di halaman yang menggunakannya.

### Aturan tampilan data

- Nilai tidak tersedia ditampilkan sebagai "—" atau "Belum tersedia", bukan 0.
- Angka demo diberi label "SIMULASI".
- Angka rekap hanya disebut "terverifikasi" setelah pemeriksaan oleh petugas berwenang.
- Data dari saksi, dokumen sumber, hasil pemeriksaan internal, dan hasil resmi penyelenggara harus menjadi sumber data yang dapat dibedakan.
- Peta tidak boleh menampilkan titik saksi/TPS atau koordinat yang tidak berasal dari sumber valid.

---

## 4. Wireframe 01 — Command Center (/)

### Tujuan

Membantu pimpinan dan pengelola melihat kondisi organisasi dan operasi, menemukan pekerjaan yang perlu perhatian, lalu membuka modul sumber untuk mengambil tindakan.

Command Center bukan tempat mengedit semua record. Ia merangkum data dari modul sumber.

### Susunan desktop

~~~text
┌──────────────────────────────────────────────────────────────────────────────┐
│ COMMAND CENTER                                      MODE / AKUN / PERIODE     │
│ Ringkasan organisasi dan operasional BSNPG DKI Jakarta                      │
│ [Operasional Organisasi ▾] [Periode Pemilihan ▾ bila dipilih] [Wilayah ▾]    │
├──────────────────────────────────────────────────────────────────────────────┤
│ RINGKASAN ORGANISASI                                                         │
│ Personel aktif │ Kegiatan berjalan │ Tugas terlambat │ Laporan terbuka       │
├──────────────────────────────────────────────────────────────────────────────┤
│ RINGKASAN SAKSI & PEMILU (hanya saat periode pemilihan dipilih)              │
│ Saksi terverifikasi │ Siap ditugaskan │ TPS tercakup │ Hasil diperiksa       │
├────────────────────────────────────────────┬─────────────────────────────────┤
│ PETA CAKUPAN / PETA TPS                    │ PRIORITAS TINDAK LANJUT         │
│                                            │ • Data saksi perlu diverifikasi │
│ Peta wilayah dengan layer yang tersedia    │ • TPS belum memiliki penugasan │
│ Klik wilayah → filter daftar terkait       │ • Dokumen hasil belum diperiksa│
│                                            │ • Laporan/kejadian perlu tindak │
├────────────────────────────────────────────┴─────────────────────────────────┤
│ PROGRES PER BIRO                         │ AKTIVITAS TERBARU                 │
│ Biro / tugas aktif / terlambat            │ Pembaruan, pelaporan, disposisi  │
├────────────────────────────────────────────┴─────────────────────────────────┤
│ KEGIATAN TERDEKAT                       │ LAPORAN / KASUS TERBUKA            │
│ Jadwal, pemilik, status                  │ Prioritas, penanggung jawab       │
└──────────────────────────────────────────────────────────────────────────────┘
~~~

### Susunan mobile

1. Judul, konteks, dan mode data.
2. Pemilih konteks dan wilayah dalam panel filter.
3. KPI dalam grid dua kolom.
4. Daftar prioritas tindak lanjut.
5. Peta dan ringkasan wilayah.
6. Kegiatan terdekat dan laporan terbuka.
7. Aktivitas terbaru.

### Komponen dan tindakan

| Bagian | Data yang ditampilkan | Tindakan |
|---|---|---|
| Ringkasan organisasi | Personel, kegiatan, tugas, laporan | Klik KPI untuk daftar terfilter |
| Ringkasan pemilu | Saksi, penugasan, cakupan TPS, hasil | Hanya aktif bila periode pemilihan dipilih |
| Peta cakupan | Wilayah dan status berdasarkan data yang tersedia | Pilih wilayah untuk membuka daftar terkait |
| Prioritas | Item yang butuh perhatian dan pemiliknya | Buka detail di modul sumber |
| Progres per biro | Pekerjaan dan laporan setiap biro | Buka workspace biro/pekerjaan |
| Aktivitas terbaru | Riwayat aksi yang tercatat | Buka record terkait |

### Aturan Command Center

- KPI tidak boleh dihitung dari sampel demo yang tidak dijelaskan.
- "TPS tercakup" harus mempunyai definisi perhitungan yang jelas dan denominator yang berasal dari master TPS untuk periode pemilihan.
- "Hasil diperiksa" berarti data dan dokumen sumber telah melewati pemeriksaan; bukan sekadar formulir terkirim.
- Data yang tidak tersedia tidak membuat widget menampilkan nilai 0.
- Daftar prioritas harus menyebut alasan, pemilik pekerjaan, tanggal pembaruan, dan tautan tindakan.
- Jangan menampilkan data sensitif personel pada ringkasan bila peran pengguna tidak berwenang.

### Status implementasi tahap 1 dan 2

**Tahap 1 — Pemisahan workspace (branch preview):**
- Route / menampilkan Command Center lintas-modul melalui CommandCenterWorkspace.
- Route /pengelolaan-saksi menampilkan administrasi pendaftar, verifikasi, penempatan, dan pemantauan saksi.
- Route /portal-saksi menjadi workspace pengguna lapangan.
- Route /pemantauan dipertahankan sebagai jalur lama untuk workspace pengelola.
- Pintasan pendaftaran saksi dari Pusat Input Data diarahkan ke /pengelolaan-saksi.
- Akun mode terintegrasi tidak menampilkan dataset demo pada Command Center, Pengelolaan Saksi, atau Portal Saksi.

**Tahap 2 — Organisasi dan Personel (mode simulasi branch preview):**
- Struktur acuan tetap enam biro, dua belas bagian, lima posisi pimpinan, dan Koordinator Sekretariat; data contoh tidak mengubah nomenklatur struktur.
- Lima posisi pimpinan dapat dihubungkan ke profil contoh untuk menguji relasi; seluruh penugasan tersebut berlabel simulasi dan tidak menyatakan pejabat aktual.
- Setiap biro dapat memiliki penanggung jawab simulasi, dan daftar unit menampilkan penanggung jawab tersebut.
- Perubahan nama biro/bagian memperbarui referensi penempatan personel yang terkait serta mencatat riwayat perubahannya.
- Personel memiliki tab Profil & Penempatan serta Riwayat Penempatan. Penempatan awal dan perpindahan unit dicatat dengan waktu, aktor simulasi, unit asal/tujuan, dan alasan.
- Penonaktifan personel mempertahankan identitas, hubungan unit, dan riwayat; tidak melakukan penghapusan permanen.
- Perubahan struktur dan personel dalam fase ini disimpan lokal pada browser menggunakan localStorage.

Pemisahan dan pengembangan tahap 2 hanya mengubah aplikasi preview. Integrasi Supabase, skema database, RLS, serta perubahan production tetap ditunda sampai fase integrasi disetujui.

---

## 5. Wireframe 02 — Organisasi (/organisasi)

### Tujuan

Menampilkan struktur yang sudah ada, pejabat/penanggung jawab jika datanya sah, personel per unit, dan hubungan koordinasi. Bukan tempat membentuk struktur baru tanpa dasar organisasi.

### Susunan desktop

~~~text
┌──────────────────────────────────────────────────────────────────────────────┐
│ ORGANISASI                                      [Cari unit / personel]       │
│ Struktur dan direktori tanggung jawab BSNPG DKI Jakarta                      │
│ [Struktur] [Daftar Unit] [Penempatan Personel] [Riwayat Perubahan]            │
├──────────────────────────────────────────────────────────────────────────────┤
│ POSISI PIMPINAN / UNIT INDUK                                                 │
│ Kepala · Sekretaris · Wakil Sekretaris · Bendahara · Wakil Bendahara         │
├────────────────────────────────────────────┬─────────────────────────────────┤
│ HIERARKI ORGANISASI                        │ DETAIL UNIT                     │
│                                            │ Nama unit                       │
│ BSNPG DKI Jakarta                          │ Kepala/penanggung jawab         │
│ ├─ Biro Organisasi                         │ Induk / relasi                   │
│ │  ├─ Bagian Hubungan Antar Lembaga        │ Personel terhubung               │
│ │  └─ Bagian Pembinaan, Evaluasi ...       │ Tugas dan program terkait        │
│ ├─ Biro Data dan Informasi                 │                                 │
│ │  ├─ Bagian Rekrutmen ...                 │ [Lihat personel] [Lihat tugas]   │
│ │  └─ Bagian Perencanaan ...               │ [Ajukan koreksi data struktur]   │
│ ├─ Biro Pengembangan SDM                   │                                 │
│ ├─ Biro Kajian Strategis ...               │                                 │
│ ├─ Biro Humas dan Multimedia               │                                 │
│ ├─ Biro Hukum dan Advokasi Pemilu          │                                 │
│ └─ Koordinator Sekretariat                 │                                 │
├────────────────────────────────────────────┴─────────────────────────────────┤
│ PENEMPATAN PERSONEL / TUGAS / RIWAYAT PERUBAHAN                              │
└──────────────────────────────────────────────────────────────────────────────┘
~~~

### Tampilan detail unit

Tab pada panel detail:
- **Ringkasan:** nama unit, induk, deskripsi dan pejabat/penanggung jawab jika telah terverifikasi.
- **Personel:** daftar personel yang terhubung ke unit.
- **Program dan tugas:** kegiatan dan pekerjaan yang menjadi tanggung jawab unit.
- **Laporan:** laporan yang dibuat atau ditangani unit.
- **Riwayat:** perubahan data, penempatan, serta aktor dan waktunya.

### Aturan struktur

- Nama dan hierarki enam biro, dua belas bagian, lima posisi pimpinan, dan Koordinator Sekretariat mengikuti konfigurasi yang sudah ada.
- Pada mode simulasi, perubahan struktur hanya untuk pengujian lokal dan harus jelas bukan pengesahan organisasi.
- Untuk penggunaan operasional, tindakan perubahan struktur dilakukan melalui permintaan perubahan yang menyertakan alasan dan dasar/rujukan keputusan. Perubahan tidak langsung mengubah struktur resmi.
- Tidak boleh menghapus unit yang masih memiliki personel, tugas, atau arsip terhubung tanpa proses pemindahan/arsip yang aman.
- Nama pejabat tidak boleh diisi dengan data contoh seolah-olah orang tersebut benar-benar menjabat.

### Tindakan utama

- Cari unit.
- Buka daftar personel unit.
- Lihat program/tugas unit.
- Ajukan koreksi data struktur.
- Ekspor daftar sesuai hak akses.
- Lihat riwayat perubahan.

---

## 6. Wireframe 03 — Personel (/personel)

### Tujuan

Menjadi direktori satu sumber untuk identitas personel internal, posisi, unit, status, riwayat penugasan, dan pengembangan kapasitas. Data saksi yang berasal dari personel yang sama harus ditautkan, bukan dibuat sebagai identitas duplikat.

### Susunan desktop

~~~text
┌──────────────────────────────────────────────────────────────────────────────┐
│ PERSONEL                                                   [+ Tambah]        │
│ Direktori personel dan penempatan unit                                      │
├──────────────────────────────────────────────────────────────────────────────┤
│ Total │ Aktif │ Perlu verifikasi │ Cuti / Nonaktif                           │
├──────────────────────────────────────────────────────────────────────────────┤
│ [Cari nama / ID / jabatan] [Biro ▾] [Bagian ▾] [Status ▾] [Wilayah ▾]       │
│ [Impor CSV] [Ekspor CSV]                                                     │
├────────────────────────────────────────────┬─────────────────────────────────┤
│ DIREKTORI PERSONEL                         │ DETAIL PERSONEL                 │
│ ID       Nama       Jabatan   Unit  Status │ Nama dan identitas              │
│ PER-001  ...        ...       ...   ...    │ Jabatan dan unit                │
│ PER-002  ...        ...       ...   ...    │ Status dan tanggal bergabung    │
│ PER-003  ...        ...       ...   ...    │ Kontak (akses terbatas)         │
│                                            │                                 │
│ [Pagination]                               │ TAB: Profil | Penempatan |      │
│                                            │ Penugasan | Academy | Riwayat   │
│                                            │                                 │
│                                            │ [Ubah profil] [Lihat unit]      │
└────────────────────────────────────────────┴─────────────────────────────────┘
~~~

### Form tambah/edit

Tahap 1 — Identitas:
- Nama lengkap (wajib).
- Jabatan (wajib).
- Email dan nomor telepon (sesuai kebutuhan dan kebijakan akses).

Tahap 2 — Penempatan:
- Biro.
- Bagian.
- Wilayah penugasan administratif bila relevan.
- Status awal.

Tahap 3 — Pemeriksaan:
- Ringkasan profil.
- Pemeriksaan indikasi duplikasi.
- Unit tujuan dan status.
- Konfirmasi simpan.

### Detail personel

- Profil dan kontak.
- Unit/posisi saat ini.
- Riwayat perubahan unit dan jabatan.
- Riwayat penugasan saksi bila orang tersebut juga menjadi saksi.
- Riwayat pelatihan dan evaluasi.
- Kegiatan dan tugas yang relevan.
- Audit trail.

### Aturan

- Satu personel mempunyai satu identitas utama.
- Profil saksi dapat ditautkan ke identitas personel setelah proses pencocokan/konfirmasi yang sesuai.
- Jangan melakukan pencocokan otomatis hanya berdasarkan nama.
- Kontak pribadi hanya terlihat oleh pengguna berwenang.
- Penghapusan permanen bukan tindakan rutin. Gunakan status nonaktif/arsip dan pertahankan riwayat.
- Impor CSV harus menampilkan pratinjau, validasi, duplikasi, jumlah baris diterima/ditolak, dan alasan penolakan.

---

## 7. Wireframe 04 — Portal Saksi (/portal-saksi)

### Tujuan

Memberi saksi satu ruang kerja yang mudah dipakai melalui ponsel untuk memahami tugas, memeriksa mandat, melakukan konfirmasi kehadiran, mengirim catatan faktual, serta melihat status laporan.

Portal saksi tidak menampilkan administrasi seluruh saksi atau data pribadi saksi lain.

### Susunan mobile-first

~~~text
┌──────────────────────────────────────────────┐
│ BSNPG ONE · PORTAL SAKSI                     │
│ Profil yang masuk / pilihan profil uji        │
├──────────────────────────────────────────────┤
│ TUGAS SAYA                                    │
│ Nama saksi                                    │
│ Status penugasan                              │
│ Jenis pemilihan / periode                     │
├──────────────────────────────────────────────┤
│ INFORMASI PENUGASAN                           │
│ Wilayah administrasi                          │
│ TPS                                           │
│ Koordinator                                   │
│ Surat mandat: tersedia / belum tersedia       │
│ [Lihat mandat]                                │
├──────────────────────────────────────────────┤
│ CHECKLIST KESIAPAN                            │
│ [ ] Memahami instruksi tugas                  │
│ [ ] Memastikan kontak koordinator              │
│ [ ] Memeriksa dokumen/perlengkapan             │
│                                              │
│ [Konfirmasi check-in]                         │
├──────────────────────────────────────────────┤
│ LAPORAN SAYA                                  │
│ [Buat laporan lapangan]                      │
│ Laporan terbaru / status / catatan             │
├──────────────────────────────────────────────┤
│ PANDUAN DAN BANTUAN                            │
│ Panduan tugas · Kontak koordinator · FAQ      │
└──────────────────────────────────────────────┘
~~~

### Alur pengguna saksi

1. Masuk dan melihat profil/penugasan miliknya.
2. Memeriksa periode, TPS, koordinator, mandat, dan instruksi.
3. Menyelesaikan checklist persiapan.
4. Melakukan check-in jika status dan persyaratan penugasan mengizinkan.
5. Mengirim catatan lapangan berbasis fakta.
6. Mengunggah bukti jika fitur upload telah aktif dan diizinkan.
7. Melihat status laporan dan permintaan informasi tambahan.

### Alur pengelola Portal Saksi

Pengelola yang memiliki izin memperoleh tampilan terpisah:
- Daftar saksi dan status.
- Filter wilayah, TPS, status verifikasi, status penugasan, serta koordinator.
- Verifikasi data.
- Penempatan dan perubahan penugasan.
- Pemeriksaan kelengkapan mandat.
- Pemantauan kehadiran.
- Penanganan pergantian/penutupan penugasan.
- Riwayat perubahan.

Jangan mencampur tampilan pengelola dengan tampilan saksi lapangan dalam satu navigasi yang membingungkan.

### Pemisahan status

Empat jalur status wajib terpisah:

| Jalur | Contoh status |
|---|---|
| Status personel | Terdaftar, diverifikasi, aktif, nonaktif |
| Status penugasan | Belum ditugaskan, ditugaskan, siap bertugas, ditutup/digantikan |
| Status kehadiran | Belum check-in, check-in tercatat, tidak hadir, digantikan |
| Status laporan | Belum dikirim, diterima, ditinjau, perlu informasi, ditindaklanjuti, selesai |

Check-in hanya mencatat konfirmasi kehadiran. Check-in tidak otomatis membuktikan bahwa saksi telah melaksanakan semua tugas, tidak otomatis berarti dokumen hasil sudah diserahkan, dan tidak otomatis mengesahkan keabsahan orang sebagai saksi.

### Batasan lokasi dan bukti

- GPS tidak dinyalakan atau diklaim aktif tanpa keputusan produk, dasar penggunaan, penjelasan kepada pengguna, dan pengujian.
- Demo check-in tidak boleh ditampilkan sebagai bukti kehadiran nyata.
- Foto/dokumen asli harus disimpan sebagai sumber bukti, bukan diganti oleh hasil kompresi/hasil edit yang menghilangkan sumber.
- Waktu pencatatan dan waktu kejadian harus dibedakan jika keduanya berbeda.

---

## 8. Wireframe 05 — Pengamanan Suara (workspace baru yang direncanakan)

### Tujuan

Menjadi ruang kerja lintas-unit untuk mengelola cakupan saksi, penerimaan data hasil yang dilaporkan, dokumen sumber, pemeriksaan internal, kejadian khusus, dan pemantauan rekapitulasi.

Workspace ini bukan sistem resmi penyelenggara pemilu dan tidak menggantikan formulir, aplikasi, atau prosedur resmi KPU/Bawaslu.

### Pemilihan konteks

Sebelum data ditampilkan, pengguna memilih:
- Jenis pemilihan.
- Periode/tahun pemilihan.
- Wilayah cakupan.
- Tahapan yang sedang dipantau.

Konfigurasi formulir, jenjang, dokumen, dan indikator harus mengikuti jenis pemilihan. Jangan mencampur Pemilu dan Pilkada dalam satu template hasil.

### Susunan desktop

~~~text
┌──────────────────────────────────────────────────────────────────────────────┐
│ PENGAMANAN SUARA                                      [Periode ▾] [Wilayah ▾]│
│ Jenis pemilihan · Tahapan · sumber data                                      │
├──────────────────────────────────────────────────────────────────────────────┤
│ TPS terdaftar │ Saksi ditugaskan │ Dokumen masuk │ Perlu pemeriksaan         │
├──────────────────────────────────────────────────────────────────────────────┤
│ [Ringkasan] [Peta TPS] [Penugasan] [Input Hasil] [Verifikasi]                 │
│ [Kejadian Khusus] [Rekapitulasi]                                             │
├────────────────────────────────────────────┬─────────────────────────────────┤
│ PETA / DAFTAR CAKUPAN TPS                  │ ANTREAN PEMERIKSAAN              │
│ Wilayah → Kecamatan → Kelurahan → TPS      │ Data belum diperiksa             │
│ Filter status penugasan dan dokumen        │ Dokumen buram/tidak lengkap      │
│                                            │ Perbedaan angka untuk diperiksa   │
├────────────────────────────────────────────┴─────────────────────────────────┤
│ STATUS PENYERAHAN DATA DAN DOKUMEN                                            │
│ TPS | Penugasan | Data saksi | Dokumen sumber | Pemeriksaan | Tindak lanjut   │
└──────────────────────────────────────────────────────────────────────────────┘
~~~

### Tab dan fungsi

| Tab | Fungsi | Output |
|---|---|---|
| Ringkasan | Indikator cakupan, penerimaan, pemeriksaan, dan isu | Ikhtisar periode pemilihan |
| Peta TPS | Wilayah dan daftar TPS berdasarkan master resmi yang digunakan | Cakupan TPS yang dapat ditelusuri |
| Penugasan | Menautkan saksi, TPS, koordinator, dan mandat | Register penugasan |
| Input Hasil | Menerima angka yang dicatat saksi beserta sumber dokumen | Data laporan saksi |
| Verifikasi | Memeriksa kesesuaian antara input dan dokumen sumber | Status hasil pemeriksaan |
| Kejadian Khusus | Catatan faktual, dokumen pendukung, dan penanggung jawab | Register kejadian dan tindak lanjut |
| Rekapitulasi | Mencatat pemantauan hasil pada jenjang relevan | Riwayat rekap dan perbandingan |

### Form input hasil

Tahap 1 — Konteks:
- Jenis pemilihan dan periode.
- Wilayah serta kode TPS dari master data yang valid.
- Identitas saksi dan penugasan terkait.

Tahap 2 — Data:
- Field angka menyesuaikan jenis pemilihan dan formulir sumber.
- Sistem menjelaskan asal setiap nilai.
- Jangan mengasumsikan satu struktur kolom berlaku untuk seluruh jenis pemilu.

Tahap 3 — Dokumen sumber:
- Foto/scan dokumen yang relevan.
- Nama formulir atau identifikasi dokumen.
- Waktu pengambilan/penerimaan.
- Keterangan faktual jika dokumen tidak lengkap atau tidak terbaca.

Tahap 4 — Review dan kirim:
- Ringkasan data.
- Identitas pengirim.
- Peringatan nilai yang belum lengkap.
- Konfirmasi bahwa angka merupakan catatan yang dilaporkan, belum otomatis terverifikasi.

### Proses verifikasi hasil

1. Petugas membuka antrean data yang menunggu pemeriksaan.
2. Membandingkan nilai satu per satu dengan dokumen sumber.
3. Memberi status: belum diperiksa, terverifikasi internal, perlu koreksi, dokumen tidak lengkap/tidak terbaca, atau perlu eskalasi.
4. Jika perlu koreksi, sistem meminta alasan dan menyimpan versi sebelumnya.
5. Perbedaan tidak otomatis diberi label pelanggaran atau kecurangan.
6. Persoalan prosedur dapat diteruskan ke fungsi hukum sesuai alur dan kewenangan.
7. Status penyelesaian disimpan beserta dokumen tindak lanjut.

### Prinsip integritas hasil

- Catatan saksi, hasil pemeriksaan internal, dan hasil resmi penyelenggara adalah tiga entitas/sumber yang berbeda.
- Dokumen sumber asli tidak ditimpa.
- Koreksi disimpan sebagai versi/riwayat baru.
- Setiap tindakan memiliki aktor, waktu, alasan, dan referensi record.
- Petugas penginput dan pemeriksa tidak boleh dianggap sebagai orang yang sama untuk semua tahapan; pemisahan tugas harus dikonfigurasi.
- Angka agregat selalu dapat ditelusuri kembali ke record TPS dan dokumen sumbernya.

---

## 9. Wireframe ringkas modul pendukung

### BSNPG Academy (/academy)

~~~text
┌──────────────────────────────────────────────────────────────────────────────┐
│ ACADEMY                                      [+ Program] [Cari] [Filter]     │
│ [Ringkasan] [Program] [Peserta] [Materi] [Evaluasi]                          │
├──────────────────────────────────────────────────────────────────────────────┤
│ Program aktif │ Peserta terdaftar │ Sedang berjalan │ Penyelesaian           │
├────────────────────────────────────────────┬─────────────────────────────────┤
│ DAFTAR PROGRAM                             │ DETAIL PROGRAM                  │
│ Nama · tipe · tanggal · status             │ Tujuan dan materi               │
│                                            │ Jadwal dan kapasitas            │
│                                            │ Peserta dan kehadiran           │
│                                            │ Hasil evaluasi                  │
│                                            │ Catatan pelatihan Bawaslu       │
│                                            │ [Lihat peserta] [Evaluasi]      │
└────────────────────────────────────────────┴─────────────────────────────────┘
~~~

Catatan pelatihan internal BSNPG harus dibedakan dari catatan pelatihan yang dilakukan Bawaslu. Jangan menampilkan sertifikat atau kelulusan jika bukti belum tersedia.

### Kegiatan (/kegiatan)

~~~text
┌──────────────────────────────────────────────────────────────────────────────┐
│ KEGIATAN                                        [+ Buat kegiatan]            │
│ [Kalender] [Daftar] [Program kerja] [Evaluasi]                               │
├──────────────────────────────────────────────────────────────────────────────┤
│ [Cari] [Kategori] [Biro pemilik] [Status] [Periode]                          │
├────────────────────────────────────────────┬─────────────────────────────────┤
│ KALENDER / DAFTAR KEGIATAN                 │ DETAIL KEGIATAN                  │
│ Agenda · tanggal · unit pemilik             │ Tujuan dan penanggung jawab     │
│ Status · pelaksana · lokasi                 │ Anggota/tim pelaksana           │
│                                            │ Anggaran sesuai kewenangan      │
│                                            │ Notulensi dan dokumentasi       │
│                                            │ Laporan dan dokumen terkait     │
└────────────────────────────────────────────┴─────────────────────────────────┘
~~~

Kegiatan memiliki pemilik yang jelas, keluaran yang diharapkan, peserta/pelaksana, dan laporan hasil. Tidak semua kegiatan harus melalui persetujuan pimpinan.

### Laporan (/laporan)

~~~text
┌──────────────────────────────────────────────────────────────────────────────┐
│ LAPORAN                                            [+ Buat laporan]          │
│ [Semua] [Menunggu tinjauan] [Perlu informasi] [Ditindaklanjuti] [Selesai]    │
├──────────────────────────────────────────────────────────────────────────────┤
│ [Cari] [Kategori] [Unit pemilik] [Wilayah] [Prioritas] [Tanggal]             │
├────────────────────────────────────────────┬─────────────────────────────────┤
│ REGISTER LAPORAN                           │ DETAIL / TINDAK LANJUT           │
│ ID · judul · pelapor · prioritas · status  │ Fakta yang dilaporkan           │
│                                            │ Sumber dan lampiran              │
│                                            │ Penanggung jawab                 │
│                                            │ Catatan pemeriksaan              │
│                                            │ Riwayat dan keputusan            │
│                                            │ [Minta informasi] [Tindak lanjut]│
└────────────────────────────────────────────┴─────────────────────────────────┘
~~~

Fakta yang diamati, keterangan pelapor, dugaan, dan kesimpulan pemeriksa harus diberi label berbeda. Status akhir tidak boleh disamakan dengan persetujuan formal kecuali proses tersebut memang didefinisikan.

### Dokumen (/dokumen)

~~~text
┌──────────────────────────────────────────────────────────────────────────────┐
│ DOKUMEN                                        [+ Tambah dokumen]            │
│ [Semua] [Surat] [Mandat] [Hasil TPS] [Laporan] [Materi] [Arsip]              │
├──────────────────────────────────────────────────────────────────────────────┤
│ [Cari] [Kategori] [Periode] [Pemilik] [Status]                               │
├────────────────────────────────────────────┬─────────────────────────────────┤
│ REPOSITORI                                 │ DETAIL DOKUMEN                   │
│ Nama · kategori · tanggal · pemilik        │ Metadata dan sumber              │
│ Status · versi · keterkaitan               │ Versi dokumen                    │
│                                            │ Hak akses/klasifikasi            │
│                                            │ Kegiatan/saksi/TPS/kasus terkait │
│                                            │ [Buka/Unduh] [Riwayat]            │
└────────────────────────────────────────────┴─────────────────────────────────┘
~~~

Mode demo yang sekarang hanya menyimpan metadata dan nama file harus tetap diberi keterangan. Jangan menunjukkan tombol unduh atau pratinjau file seolah konten berkas tersedia.

### Pusat Input Data (/input-data)

Berfungsi sebagai pintu masuk/panduan ke formulir, bukan database kedua. Formulir ditampilkan menurut hak akses dan konteks kerja:
- Personel dan struktur organisasi.
- Pendaftaran saksi.
- Program Academy.
- Kegiatan.
- Laporan dan kejadian.
- Dokumen.
- Input data hasil TPS setelah Pengamanan Suara tersedia.

Setiap formulir menggunakan pola: data utama → rincian/konteks → periksa → simpan. Untuk hasil TPS, perlu konteks periode pemilihan dan master TPS terlebih dahulu.

### Asisten AI (/ai-assistant)

- Pencarian dan ringkasan hanya dari data yang dapat diakses pengguna.
- Jawaban mencantumkan modul dan record sumber.
- AI tidak mengesahkan data, memutus sengketa, menetapkan saksi, mengubah hasil, atau menyetujui keputusan.
- Tindakan tulis harus melalui formulir dan pemeriksaan pada modul sumber.
- Jika data tidak tersedia, AI mengatakan tidak tersedia, bukan mengarang ringkasan.
- Riwayat percakapan tidak boleh memperluas akses terhadap data yang tidak diizinkan.

---

## 10. Relasi data lintas modul

Relasi berikut merupakan prinsip desain. Implementasi database baru dilakukan setelah disepakati di fase integrasi.

| Entitas utama | Relasi penting |
|---|---|
| Personel | Unit organisasi, jabatan, program Academy, tugas dan identitas saksi bila ditautkan |
| Unit organisasi | Personel, penanggung jawab, program, tugas dan laporan |
| Periode pemilihan | Jenis pemilihan, jadwal, wilayah, master TPS, penugasan, data hasil, kejadian |
| Saksi | Personel (jika cocok dan ditautkan), pelatihan, penugasan, mandat, check-in dan laporan |
| Penugasan | Saksi, periode, TPS, koordinator, mandat, riwayat perubahan |
| TPS | Periode, wilayah administratif, penugasan, data laporan saksi, dokumen sumber dan verifikasi |
| Data hasil saksi | TPS, saksi, dokumen sumber, versi, pemeriksa dan status |
| Hasil pemeriksaan internal | Data hasil saksi, pemeriksa, bukti, temuan dan tindak lanjut |
| Kegiatan | Pemilik unit, peserta, jadwal, laporan, dokumen dan hasil evaluasi |
| Laporan | Pelapor, unit pemilik, kegiatan/penugasan/TPS/kasus terkait, lampiran dan tindak lanjut |
| Dokumen | Pemilik, kategori, versi, klasifikasi, dan record yang terkait |
| Tugas/disposisi | Pembuat, unit tujuan, penanggung jawab, tenggat, status dan riwayat |

Tidak boleh ada input berulang jika record yang sama sudah tersedia. Modul lain menggunakan referensi ID ke sumber data yang sama.

---

## 11. Standar hak akses dan audit

### Hak akses minimum

- Kepala: ringkasan lintas-unit dan keputusan yang menjadi kewenangannya.
- Sekretaris/Wakil Sekretaris: koordinasi, disposisi dan pemantauan pekerjaan sesuai delegasi.
- Bendahara/Wakil Bendahara: akses keuangan sesuai kewenangan.
- Kepala Biro: pekerjaan dan data biro masing-masing.
- Kepala Bagian: pekerjaan dan data bagian masing-masing.
- Koordinator Sekretariat: administrasi, agenda, surat, logistik, dan arsip sesuai kewenangan.
- Koordinator lapangan: hanya wilayah/penugasan yang diberikan.
- Saksi: hanya profil, mandat, penugasan, panduan, dan laporan miliknya.

Matriks final harus disesuaikan dengan SK, penetapan personel, dan pendelegasian yang berlaku. Nama jabatan struktural dan peran operasional tidak boleh disamakan tanpa dasar.

### Audit trail minimum

Setiap perubahan penting menyimpan:
- Identitas pengguna.
- Tanggal dan waktu.
- Modul dan record.
- Jenis tindakan.
- Nilai sebelum dan sesudah.
- Alasan perubahan jika relevan.
- Referensi dokumen atau persetujuan jika diwajibkan.

Record hasil dan dokumen sumber tidak boleh dihapus/ditimpa tanpa mekanisme versi, pembatalan, atau arsip yang dapat ditelusuri.

---

## 12. Kriteria penerimaan wireframe sebelum coding

### Command Center
- Menampilkan konteks Operasional Organisasi dan Periode Pemilihan dengan jelas.
- KPI mempunyai definisi, sumber dan periode.
- Klik KPI membawa pengguna ke daftar yang sesuai.
- Tidak ada angka palsu atau klaim data aktif saat hanya mode demo.

### Organisasi
- Seluruh struktur yang sudah ada tampil persis dan konsisten.
- Tidak ada perubahan struktur resmi tanpa alur permintaan/otorisasi.
- Detail unit menampilkan personel, pekerjaan, dan riwayat.

### Personel
- Pencarian/filter dan detail bekerja.
- Duplikasi ditandai sebelum penyimpanan.
- Personel terhubung dengan unit, penugasan dan pelatihan tanpa membuat identitas ganda.
- Kontak mengikuti akses yang tepat.

### Portal Saksi
- Tampilan saksi dan pengelola terpisah.
- Saksi hanya melihat data tugas miliknya.
- Check-in tidak dianggap menyelesaikan tugas.
- Penugasan, mandat, kehadiran dan laporan memiliki status tersendiri.
- Demo tidak mengklaim GPS atau kehadiran nyata.

### Pengamanan Suara
- Periode dan jenis pemilihan dipilih sebelum input hasil.
- Input selalu terhubung dengan TPS dan penugasan yang sesuai.
- Dokumen sumber terjaga.
- Data laporan saksi dibedakan dari hasil resmi.
- Perbedaan angka menjadi antrean pemeriksaan, bukan kesimpulan otomatis.
- Perubahan dan verifikasi memiliki audit trail.

### Semua modul
- Loading, empty, error, success, dan permission-denied states tersedia.
- Mobile dapat dipakai tanpa tabel desktop yang menyempit.
- Semua tombol melakukan tindakan yang jelas.
- Demo dan data terintegrasi tidak bercampur.

---

## 13. Urutan implementasi setelah wireframe disetujui

1. **Pemisahan Command Center dan pengelolaan saksi** — jadikan halaman utama ringkasan lintas-modul; pertahankan Portal Saksi sebagai workspace tersendiri.
2. **Organisasi** — kunci struktur acuan, perbaiki detail unit dan riwayat/perubahan yang berwenang.
3. **Personel** — hubungkan profil, unit, riwayat penugasan, dan Academy.
4. **Portal Saksi** — pisahkan tampilan pengelola dan saksi, pecah status menjadi jalur personel/penugasan/kehadiran/laporan.
5. **Pengamanan Suara** — bangun konteks pemilihan, master TPS, input hasil, dokumen sumber, verifikasi, kejadian dan rekapitulasi.
6. **Academy, Kegiatan, Laporan, Dokumen** — lengkapi relasi antar-record, kepemilikan, penanggung jawab, riwayat dan arsip.
7. **Command Center lanjutan** — tarik KPI dari modul-modul yang sudah konsisten.
8. **AI Assistant** — aktifkan analisis baca-saja setelah tata kelola data dan hak akses siap.

### Batas rilis

- Tahap dokumen/wireframe tidak mengubah aplikasi runtime.
- Tahap implementasi berjalan di branch preview dan Pull Request untuk review.
- Tidak mengubah production, Supabase, RLS, authentication, secrets, storage policy, atau konfigurasi provider tanpa persetujuan eksplisit.
- Jangan menyebut fitur baru tersedia di preview sebelum kode diimplementasikan, diuji, dan deployment diverifikasi.


---

## 12. Tahap 3 — Pengamanan Suara (preview demo)

Route **/pengamanan-suara** ditambahkan sebagai workspace operasional pemilu, bukan biro atau unit struktural baru.

### Fitur yang tersedia pada mode simulasi
- Konfigurasi nama, jenis/konteks, status, dan tanggal periode. Periode ditampilkan eksplisit pada workspace.
- Master TPS dengan kode unik per periode, kota administrasi, kecamatan, kelurahan, dan alamat/penanda lokasi.
- Penugasan maksimal dua saksi per TPS. Profil harus berstatus terverifikasi dan satu saksi tidak dapat ditugaskan berulang pada periode yang sama.
- Pencatatan ringkasan DPT, pemilih hadir, suara sah, dan suara tidak sah, dengan nomor formulir/referensi sumber dan catatan.
- Validasi aritmetika dasar: pemilih hadir tidak boleh melebihi DPT; suara sah + tidak sah tidak boleh melebihi pemilih hadir.
- Jenis sumber dibedakan antara laporan saksi, dokumen rekap internal, dan dokumen resmi penyelenggara.
- Pemeriksaan internal berjenjang: Dikirim → Ditinjau → Diperiksa internal, atau Perlu klarifikasi. Status pemeriksaan internal bukan sertifikasi hasil resmi.
- Riwayat aktivitas merekam konfigurasi periode, perubahan master TPS, penugasan/pembatalan saksi, penerimaan catatan hasil, dan perubahan status pemeriksaan.
- Cakupan wilayah diringkas dari master TPS. Peta geografis belum diaktifkan karena koordinat TPS belum tersedia atau diverifikasi; aplikasi tidak menebak koordinat dari alamat teks.

### Batas data dan integrasi
- Seluruh perubahan disimpan pada localStorage browser akun uji; tidak tersinkron antarperangkat dan tidak dikirim ke Supabase.
- Dataset awal TPS/penugasan diturunkan dari data saksi simulasi yang sudah ada. Data awal tidak mewakili TPS atau penugasan resmi.
- Akun terintegrasi hanya melihat status workspace belum diaktifkan; dataset demo tidak ditampilkan.
- Tidak ada perhitungan pemenang, klaim hasil resmi, koneksi ke sistem penyelenggara, atau publikasi data pemilu.


---

## 14. Tahap 4 — Relasi Kegiatan, Laporan, dan Dokumen (preview demo)

Workspace demo untuk Kegiatan, Laporan, dan Dokumen diperkuat agar menjadi satu alur operasional yang dapat ditelusuri tanpa membuat database ganda.

### Kegiatan
- Setiap kegiatan demo menyimpan unit pemilik dan penanggung jawab/koordinator.
- Status mengikuti siklus **Direncanakan → Berlangsung → Selesai**.
- Perubahan status, pembuatan, dan penghapusan dicatat pada riwayat aktivitas lokal.
- Data tetap terhubung ke ID record; nama unit dan penanggung jawab hanya metadata contoh, bukan pengesahan penugasan struktural.

### Laporan
- Laporan dapat ditautkan ke satu kegiatan melalui ID kegiatan.
- Status tindak lanjut dapat dipilih: Diterima, Ditinjau, Perlu informasi, Ditindaklanjuti, atau Selesai.
- Pembuatan dan perubahan status dicatat dalam riwayat lintas modul.
- Keterangan yang dikirim pelapor tidak otomatis dianggap fakta terverifikasi. Tampilan mengingatkan pengguna untuk membedakan fakta, dugaan, dan hasil pemeriksaan.

### Dokumen
- Metadata dokumen meliputi versi, klasifikasi (Internal/Terbatas/Publik), unit pemilik, dan keterkaitan opsional ke kegiatan serta laporan.
- Repositori demo tidak berpura-pura menyimpan konten file. Tombol unduh placeholder dihilangkan; tersedia ekspor JSON metadata saja.
- Metadata pembuatan dan ekspor dicatat dalam riwayat lintas modul. Klasifikasi pada mode demo adalah label informasi, bukan enforcement hak akses.

### Riwayat lintas modul
- Kegiatan, Laporan, dan Dokumen menampilkan ringkasan perubahan terbaru.
- Riwayat, relasi record, dan metadata disimpan pada localStorage browser akun uji.
- Tidak tersinkron antarperangkat, tidak dikirim ke Supabase, dan tidak mengubah data operasional/organisasi yang sesungguhnya.
- Pengujian penerimaan mencakup siklus status kegiatan, keterkaitan laporan ke kegiatan, keterkaitan dokumen ke kegiatan/laporan, ekspor metadata JSON, serta persistensi riwayat setelah navigasi.

### Batas integrasi
Tahap ini memperbaiki alur demo dan kontrak relasi pada tipe TypeScript. Belum membuat tabel database baru, Storage bucket, aturan akses, atau integrasi file server. Desain skema dan RLS dilakukan terpisah setelah persetujuan fase integrasi.

---
## 15. Tahap 5 — BSNPG Academy: peserta, kehadiran, evaluasi, dan sertifikat simulasi

### Siklus peserta
- Personel berstatus **Aktif** dapat didaftarkan ke program yang belum berstatus Selesai.
- Satu personel hanya dapat terdaftar satu kali pada program yang sama.
- Jumlah pendaftar tidak boleh melampaui kapasitas yang dikonfigurasi.
- Program yang sudah Selesai menutup pendaftaran baru.

### Kehadiran dan evaluasi
- Kehadiran dicatat sebagai Belum direkap, Hadir, Izin, atau Tidak hadir.
- Nilai hanya dapat dicatat setelah kehadiran berstatus Hadir.
- Nilai berupa bilangan bulat 0–100; ambang kelulusan demo adalah 70.
- Perubahan kehadiran mengosongkan evaluasi sebelumnya agar penilaian tidak tetap berlaku ketika status kehadiran berubah.
- Hasil hanya berupa Lulus atau Tidak lulus pada dataset simulasi.

### Sertifikat
- Status sertifikat hanya dapat dicatat setelah peserta Hadir dan lulus evaluasi.
- Sistem menyimpan kode referensi DEMO-CERT dan status **Dicatat (simulasi)**.
- Tidak membuat PDF, tanda tangan, QR validasi, atau sertifikat resmi.
- Ambang nilai dan aturan ini adalah parameter simulasi, bukan kebijakan sertifikasi organisasi yang telah disahkan.

### Rekap dan audit
- Rekap peserta per program dapat diekspor sebagai CSV.
- Pendaftaran, perubahan kehadiran, evaluasi, dan pencatatan sertifikat masuk ke riwayat Academy.
- Koleksi peserta dan riwayat disimpan pada localStorage browser akun uji; tidak tersinkron antarperangkat dan tidak dikirim ke Supabase.

---
## 16. Tahap 6 — Command Center sebagai ringkasan lintas-modul

Command Center pada mode simulasi kini membaca koleksi lokal yang sama dengan workspace sumber, sehingga ringkasan tidak memakai salinan angka yang ditulis terpisah.

### Sumber ringkasan
- **Pengamanan Suara:** periode aktif, jumlah master TPS, TPS yang memiliki penugasan saksi, catatan hasil yang menunggu pemeriksaan, dan catatan yang sudah diperiksa internal.
- **BSNPG Academy:** jumlah program, program yang belum selesai, peserta terdaftar, peserta hadir, peserta lulus evaluasi, dan status sertifikat simulasi.
- **Dokumen:** jumlah metadata dokumen dan jumlah record berklasifikasi Terbatas, serta daftar metadata terbaru.
- **Riwayat operasional:** menggabungkan riwayat Kegiatan, Laporan, Dokumen, Academy, dan audit Pengamanan Suara dengan pengurutan waktu terbaru.
- Pintasan dashboard mengarah ke workspace sumber; perubahan tetap dilakukan di modul pemilik record.

### Aturan konsistensi dan batas
- Semua indikator di atas berlabel atau berada dalam MODE SIMULASI. Angka diambil dari localStorage browser akun uji.
- Periode/TPS/hasil hanya ditampilkan sebagai belum tersedia ketika workspace belum dibuat, bukan dianggap nol data operasional.
- Data peserta dan sertifikat Academy tetap berupa catatan latihan; tidak menyatakan pelatihan atau sertifikasi resmi.
- Data dokumen tetap metadata saja. Tidak ada isi file yang diunggah atau ditampilkan dari penyimpanan server.
- Akun terintegrasi tetap melihat placeholder Command Center; dataset demo dan angka simulasi tidak ditampilkan.
- Belum ada koneksi Supabase, database, Storage, sistem resmi penyelenggara, atau sinkronisasi antarperangkat.
- Smoke test memeriksa ringkasan Pengamanan Suara, Academy, metadata dokumen dan riwayat lintas modul setelah masing-masing workspace menulis data demo.
