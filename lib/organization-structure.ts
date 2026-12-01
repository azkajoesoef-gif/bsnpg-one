export const coreLeadershipPositions = [
  "Kepala",
  "Sekretaris",
  "Wakil Sekretaris",
  "Bendahara",
  "Wakil Bendahara",
] as const;

export const organizationBureaus = [
  {
    name: "Biro Organisasi",
    sections: [
      "Bagian Hubungan Antar Lembaga",
      "Bagian Pembinaan, Evaluasi dan Pengembangan Saksi",
    ],
  },
  {
    name: "Biro Data dan Informasi",
    sections: [
      "Bagian Rekrutmen, Seleksi dan Pengelolaan Database Saksi",
      "Bagian Perencanaan dan Penempatan Saksi",
    ],
  },
  {
    name: "Biro Pengembangan SDM",
    sections: [
      "Bagian Pendidikan dan Pelatihan Saksi",
      "Bagian Pengembangan Jaringan Pemilih",
    ],
  },
  {
    name: "Biro Kajian Strategis dan Teritorial Pemilu",
    sections: [
      "Bagian Kajian Strategis dan Teritorial Pemilu Nasional dan PILPRES (dan Luar Negeri Khusus DAPIL Jakarta II)",
      "Bagian Kajian Strategis dan Teritorial PILKADA dan PILEG Daerah",
    ],
  },
  {
    name: "Biro Humas dan Multimedia",
    legacyNames: ["Biro Humas"],
    sections: [
      "Bagian Produksi Multimedia dan Dokumentasi",
      "Bagian Media Sosial dan Penggalangan Opini",
    ],
  },
  {
    name: "Biro Hukum dan Advokasi Pemilu",
    sections: [
      "Bagian Perundangan dan Penyelesaian Sengketa Pemilu",
      "Bagian Sosialisasi Perlindungan dan Advokasi Pemilu",
    ],
  },
] as const;

export const additionalOrganizationUnits = ["Koordinator Sekretariat"] as const;

export const proposedBureauCount = organizationBureaus.length;
export const proposedSectionCount = organizationBureaus.reduce(
  (count, bureau) => count + bureau.sections.length,
  0
);