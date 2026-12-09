"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { organizationBureaus, additionalOrganizationUnits } from "@/lib/organization-structure";
import { demoPersonel, demoTrainingPrograms, demoSeedVersion } from "@/lib/demo-dataset";
import { useDemoCollection } from "@/lib/use-demo-collection";
import { InputField, InputFlowModal, InputReview, InputSelect, type InputFlowStep } from "@/app/input-flow";

type PreviewModule = "personel" | "organisasi" | "academy";
type PersonStatus = "Aktif" | "Perlu verifikasi" | "Cuti" | "Nonaktif";
type DemoPerson = (typeof demoPersonel)[number];
type DemoProgram = { id: string; title: string; type: string; date: string; people: number; progress: number; status: string };
type DemoBureau = { name: string; sections: string[] };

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

function makeId(prefix: string) {
  return prefix + "-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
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
  const [people, setPeople] = useDemoCollection<DemoPerson>("bsnpg-one-demo-personnel-v1" + "-" + demoSeedVersion, demoPersonel);
  const [programs, setPrograms] = useDemoCollection<DemoProgram>("bsnpg-one-demo-programs-v1" + "-" + demoSeedVersion, demoTrainingPrograms);
  const [bureaus, setBureaus] = useDemoCollection<DemoBureau>("bsnpg-one-demo-bureaus-v1" + "-" + demoSeedVersion, organizationBureaus.map((item) => ({ name: item.name, sections: [...item.sections] })));
  const [supportUnits, setSupportUnits] = useDemoCollection<string>("bsnpg-one-demo-support-units-v1" + "-" + demoSeedVersion, [...additionalOrganizationUnits]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("Semua status");
  const [page, setPage] = useState(1);
  const [selectedPersonId, setSelectedPersonId] = useState(demoPersonel[0]?.id ?? "");
  const [selectedBureauIndex, setSelectedBureauIndex] = useState<number | null>(0);
  const [selectedProgramId, setSelectedProgramId] = useState(demoTrainingPrograms[0]?.id ?? "");
  const [showPersonForm, setShowPersonForm] = useState(false);
  const [editingPersonId, setEditingPersonId] = useState<string | null>(null);
  const [showProgramForm, setShowProgramForm] = useState(false);
  const [editingProgramId, setEditingProgramId] = useState<string | null>(null);
  const [showUnitForm, setShowUnitForm] = useState(false);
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

  const peopleFiltered = useMemo(() => people.filter((person) => {
    const query = search.trim().toLocaleLowerCase("id-ID");
    const matchesQuery = !query || [person.id, person.name, person.position, person.unit, person.section, person.region, person.email].join(" ").toLocaleLowerCase("id-ID").includes(query);
    return matchesQuery && (status === "Semua status" || person.status === status);
  }), [people, search, status]);

  const programsFiltered = useMemo(() => programs.filter((program) => {
    const query = search.trim().toLocaleLowerCase("id-ID");
    const matchesQuery = !query || [program.id, program.title, program.type, program.date].join(" ").toLocaleLowerCase("id-ID").includes(query);
    return matchesQuery && (status === "Semua status" || program.status === status);
  }), [programs, search, status]);

  const selectedPerson = people.find((person) => person.id === selectedPersonId) ?? peopleFiltered[0];
  const selectedBureau = selectedBureauIndex === null ? null : bureaus[selectedBureauIndex];
  const selectedBureauPeople = selectedBureau ? people.filter((person) => person.unit === selectedBureau.name) : [];
  const selectedProgram = programs.find((program) => program.id === selectedProgramId) ?? programsFiltered[0];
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
    setEditingPersonId(person.id); setPersonName(person.name); setPersonEmail(person.email);
    setPersonPhone(person.phone); setPersonPosition(person.position); setPersonUnit(person.unit);
    setPersonSection(person.section); setPersonRegion(person.region); setPersonStatus(person.status);
    setShowPersonForm(true); setNotice("");
  }
  function savePerson(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const current = people.find((person) => person.id === editingPersonId);
    const item: DemoPerson = {
      id: current?.id ?? makeId("DEMO-PER"),
      name: personName.trim(), position: personPosition.trim(), unit: personUnit,
      section: personSection, status: personStatus, region: personRegion,
      email: personEmail.trim(), phone: personPhone.trim(),
      joinedAt: current?.joinedAt ?? new Date().toISOString(),
    };
    setPeople((items) => current ? items.map((person) => person.id === current.id ? item : person) : [item, ...items]);
    setSelectedPersonId(item.id); setShowPersonForm(false); setNotice(editingPersonId ? "Perubahan personel tersimpan di data simulasi browser ini." : "Personel demo berhasil ditambahkan.");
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

  function saveUnit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = unitName.trim();
    if (unitType === "Biro") {
      setBureaus((items) => [...items, { name, sections: [] }]);
      setSelectedBureauIndex(bureaus.length);
    } else if (unitType === "Bagian") {
      const index = Math.max(0, bureaus.findIndex((bureau) => bureau.name === unitParent));
      setBureaus((items) => items.map((bureau, itemIndex) => itemIndex === index ? { ...bureau, sections: [...bureau.sections, name] } : bureau));
      setSelectedBureauIndex(index);
    } else {
      setSupportUnits((items) => [...items, name]);
    }
    setUnitName(""); setShowUnitForm(false); setNotice("Unit organisasi ditambahkan ke struktur simulasi lokal.");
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
        <InputSelect
          label="Jenis unit"
          value={unitType}
          onChange={setUnitType}
          options={["Biro", "Bagian", "Unit pendukung"]}
          required
        />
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
        <ReviewRows rows={[
          ["Jenis", unitType],
          ["Nama", unitName],
          ["Induk", unitType === "Bagian" ? unitParent : unitType === "Biro" ? "Tingkat biro" : "Di luar biro"],
        ]} />
      ),
    },
  ];

  return (
    <div className="demo-workspace-root">
      <header className="demo-workspace-header">
        <div><span className="demo-workspace-eyebrow">{copy.eyebrow} · DATASET {demoSeedVersion}</span><h1>{copy.title}</h1><p>{copy.description}</p></div>
        <div className="demo-workspace-header-actions">
          {module === "personel" && <button type="button" className="input-flow-launch" onClick={openNewPerson}>＋ Tambah personel</button>}
          {module === "organisasi" && <button type="button" className="input-flow-launch" onClick={() => { setUnitType("Bagian"); setUnitParent(bureaus[0]?.name ?? ""); setUnitName(""); setShowUnitForm(true); }}>＋ Tambah unit</button>}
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
            <div className="demo-workspace-toolbar">
              <input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Cari nama, ID, jabatan, bagian, wilayah…" aria-label="Cari personel"/>
              <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Filter status personel">
                <option>Semua status</option>{personStatuses.map((value) => <option key={value}>{value}</option>)}
              </select>
              {(search || status !== "Semua status") && <button type="button" onClick={() => { setSearch(""); setStatus("Semua status"); setPage(1); }}>Reset</button>}
            </div>
            <div className="demo-personnel-list">
              {visiblePeople.map((person) => <button type="button" key={person.id} onClick={() => setSelectedPersonId(person.id)} className={"demo-personnel-row" + (selectedPerson?.id === person.id ? " is-selected" : "")}>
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
              <dl className="demo-record-fields">
                <div><dt>ID Personel</dt><dd>{selectedPerson.id}</dd></div><div><dt>Biro</dt><dd>{selectedPerson.unit}</dd></div><div><dt>Bagian</dt><dd>{selectedPerson.section}</dd></div><div><dt>Wilayah</dt><dd>{selectedPerson.region}</dd></div><div><dt>Email</dt><dd>{selectedPerson.email || "—"}</dd></div><div><dt>Kontak</dt><dd>{selectedPerson.phone || "—"}</dd></div>
              </dl>
              <button type="button" className="input-flow-inline-action" onClick={() => openEditPerson(selectedPerson)}>Ubah profil</button>
              <div className="demo-context-links"><Link href="/organisasi">Lihat struktur organisasi ↗</Link><Link href="/academy">Buka Academy ↗</Link></div>
            </div> : <div className="demo-workspace-empty">Pilih profil dari daftar untuk melihat konteks.</div>}
          </WorkspacePanel>
        </div>
      </>}

      {module === "organisasi" && <>
        <section className="demo-workspace-stats"><Stat label="Biro" value={String(bureaus.length)} detail="Konfigurasi simulasi"/><Stat label="Bagian" value={String(sectionCount)} detail="Unit turunan"/><Stat label="Personel contoh" value={String(people.length)} detail="Distribusi sintetis"/><Stat label="Unit pendukung" value={String(supportUnits.length)} detail="Konfigurasi simulasi"/></section>
        <div className="demo-workspace-split">
          <WorkspacePanel title="HIERARKI ORGANISASI"><div className="demo-bureau-list">
            {bureaus.map((bureau,index) => { const count=people.filter((person) => person.unit===bureau.name).length; return <button type="button" key={bureau.name} onClick={() => setSelectedBureauIndex(index)} className={"demo-bureau-row"+(selectedBureauIndex===index?" is-selected":"")}><span className="demo-bureau-index">{String(index+1).padStart(2,"0")}</span><span className="demo-bureau-main"><strong>{bureau.name}</strong><small>{bureau.sections.length} bagian · {count} profil</small></span><span className="demo-bureau-bar"><i style={{width:(count/Math.max(1,people.length)*100)+"%"}}/></span><span className="demo-row-chevron">›</span></button>;})}
            {supportUnits.map((unit,index) => <div className="demo-bureau-row" key={unit}><span className="demo-bureau-index">U{index+1}</span><span className="demo-bureau-main"><strong>{unit}</strong><small>Unit pendukung</small></span></div>)}
          </div></WorkspacePanel>
          <WorkspacePanel title="DETAIL UNIT ORGANISASI">{selectedBureau ? <div className="demo-record-context"><span className="demo-workspace-eyebrow">BIRO TERPILIH</span><h2 className="demo-context-title">{selectedBureau.name}</h2><div className="demo-context-stat-row"><strong>{selectedBureau.sections.length}</strong><span>bagian dalam unit</span></div><div className="demo-context-stat-row"><strong>{selectedBureauPeople.length}</strong><span>profil personel contoh</span></div><h3>Bagian</h3><ul className="demo-section-list">{selectedBureau.sections.map((section) => <li key={section}><span>{section}</span><strong>{people.filter((person) => person.unit===selectedBureau.name && person.section===section).length}</strong></li>)}</ul><p className="demo-context-disclaimer">Struktur ini hanya konfigurasi demonstrasi, bukan pengesahan jabatan.</p></div> : <div className="demo-workspace-empty">Pilih biro pada hierarki untuk membuka detail.</div>}</WorkspacePanel>
        </div>
      </>}

      {module === "academy" && <>
        <section className="demo-workspace-stats"><Stat label="Program" value={String(programs.length)} detail="Katalog simulasi"/><Stat label="Kapasitas peserta" value={participants.toLocaleString("id-ID")} detail="Akumulasi simulasi"/><Stat label="Rata-rata progres" value={averageProgress+"%"} detail="Seluruh program"/><Stat label="Selesai" value={String(completedPrograms)} detail="Status program"/></section>
        <div className="demo-workspace-split">
          <WorkspacePanel title="KATALOG PEMBELAJARAN"><div className="demo-workspace-toolbar"><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari program atau kategori…" aria-label="Cari program"/><select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter program"><option>Semua status</option>{programStatuses.map((value) => <option key={value}>{value}</option>)}</select></div>
            <div className="demo-program-list">{programsFiltered.map((program) => <button type="button" key={program.id} onClick={() => setSelectedProgramId(program.id)} className={"demo-program-row"+(selectedProgram?.id===program.id?" is-selected":"")}><span className="demo-program-icon">▣</span><span className="demo-program-main"><strong>{program.title}</strong><small>{program.type} · {program.date}</small></span><StatusPill value={program.status}/><span className="demo-row-chevron">›</span></button>)}{programsFiltered.length===0 && <div className="demo-workspace-empty">Program tidak ditemukan.</div>}</div>
          </WorkspacePanel>
          <WorkspacePanel title="DETAIL PROGRAM">{selectedProgram ? <div className="demo-record-context"><span className="demo-workspace-eyebrow">{selectedProgram.type} · {selectedProgram.id}</span><h2 className="demo-context-title">{selectedProgram.title}</h2><StatusPill value={selectedProgram.status}/><dl className="demo-record-fields"><div><dt>Tanggal</dt><dd>{new Date(selectedProgram.date+"T00:00:00").toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"})}</dd></div><div><dt>Kapasitas</dt><dd>{selectedProgram.people.toLocaleString("id-ID")} peserta</dd></div><div><dt>Progress</dt><dd>{selectedProgram.progress}%</dd></div></dl><div className="demo-progress-track"><i style={{width:selectedProgram.progress+"%"}}/></div><button type="button" className="input-flow-inline-action" onClick={() => openEditProgram(selectedProgram)}>Ubah program</button><p className="demo-context-disclaimer">Jadwal dan peserta adalah data sintetis; bukan daftar pelatihan resmi.</p></div> : <div className="demo-workspace-empty">Pilih program dari katalog untuk melihat detail.</div>}</WorkspacePanel>
        </div>
      </>}

      {showPersonForm && <InputFlowModal title={editingPersonId ? "Ubah profil personel" : "Tambah personel"} description="Isi formulir terarah. Kolom bertanda * wajib dilengkapi." steps={personSteps} onClose={() => setShowPersonForm(false)} onSubmit={savePerson} submitLabel={editingPersonId ? "Simpan perubahan" : "Simpan personel demo"}/>}
      {showProgramForm && <InputFlowModal title={editingProgramId ? "Ubah program Academy" : "Tambah program Academy"} description="Susun informasi program, jadwal dan kapasitas secara berurutan." steps={programSteps} onClose={() => setShowProgramForm(false)} onSubmit={saveProgram} submitLabel={editingProgramId ? "Simpan perubahan" : "Simpan program demo"}/>}
      {showUnitForm && <InputFlowModal title="Tambah unit organisasi" description="Tambahkan struktur bertahap sesuai tingkat unit." steps={unitSteps} onClose={() => setShowUnitForm(false)} onSubmit={saveUnit} submitLabel="Tambahkan unit demo"/>}
    </div>
  );
}
