"use client";

import { useMemo, useState } from "react";
import { organizationBureaus, additionalOrganizationUnits, coreLeadershipPositions } from "@/lib/organization-structure";
import { demoPersonel, demoTrainingPrograms, demoSeedVersion } from "@/lib/demo-dataset";

type PreviewModule = "personel" | "organisasi" | "academy";
const pageSize = 10;
const titles:Record<PreviewModule,{eyebrow:string;title:string;description:string}> = {
  personel:{eyebrow:"People intelligence",title:"Personel Management",description:"Direktori personel contoh dengan jabatan, unit kerja, status, wilayah, dan kontak tersamarkan."},
  organisasi:{eyebrow:"Organization graph",title:"Peta Organisasi",description:"Eksplorasi konfigurasi enam biro, dua belas bagian, dan distribusi personel pada struktur contoh."},
  academy:{eyebrow:"Learning operations",title:"BSNPG Academy",description:"Katalog program pelatihan beserta jadwal, kapasitas, status pendaftaran, dan progres pembelajaran."}
};
function Stat({label,value,detail}:{label:string;value:string;detail:string}) {
  return <article className="min-w-0 rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm sm:rounded-2xl sm:p-4"><p className="text-[10px] leading-snug font-medium text-slate-500 sm:text-xs">{label}</p><p className="mt-1.5 text-2xl font-extrabold tabular-nums tracking-tight text-[#10213d] sm:mt-2 sm:text-3xl">{value}</p><p className="mt-1 text-[10px] leading-snug text-slate-400 sm:text-[11px]">{detail}</p></article>;
}
export function DemoAdminPreview({module}:{module:PreviewModule}) {
  const [search,setSearch]=useState("");
  const [status,setStatus]=useState("Semua status");
  const [selected,setSelected]=useState<number|null>(null);
  const [page,setPage]=useState(1);
  const people=useMemo(()=>demoPersonel.filter(person=>{
    const q=search.trim().toLocaleLowerCase("id-ID");
    const matchesQuery=!q||[person.id,person.name,person.position,person.unit,person.section,person.region,person.email].join(" ").toLocaleLowerCase("id-ID").includes(q);
    return matchesQuery&&(status==="Semua status"||person.status===status);
  }),[search,status]);
  const programs=useMemo(()=>demoTrainingPrograms.filter(program=>{
    const q=search.trim().toLocaleLowerCase("id-ID");
    return (!q||[program.id,program.title,program.type,program.date].join(" ").toLocaleLowerCase("id-ID").includes(q))&&(status==="Semua status"||program.status===status);
  }),[search,status]);
  const totalPages=Math.max(1,Math.ceil(people.length/pageSize));
  const visiblePeople=people.slice((page-1)*pageSize,page*pageSize);
  const statusCounts={
    active:demoPersonel.filter(p=>p.status==="Aktif").length,
    review:demoPersonel.filter(p=>p.status==="Perlu verifikasi").length,
    leave:demoPersonel.filter(p=>p.status==="Cuti").length,
    inactive:demoPersonel.filter(p=>p.status==="Nonaktif").length,
  };
  const selectedBureau=selected===null?null:organizationBureaus[selected];
  const selectedPeople=selectedBureau?demoPersonel.filter(p=>p.unit===selectedBureau.name):[];
  const totalParticipants=demoTrainingPrograms.reduce((sum,p)=>sum+p.people,0);
  const averageProgress=Math.round(demoTrainingPrograms.reduce((sum,p)=>sum+p.progress,0)/demoTrainingPrograms.length);

  function resetFilters() { setSearch("");setStatus("Semua status");setPage(1); }

  return <div className="space-y-5">
    <section className="relative overflow-hidden rounded-3xl bg-[#101c35] p-6 text-white shadow-xl shadow-slate-900/10 md:p-8">
      <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[34px] border-white/[.04]"/>
      <div className="relative max-w-3xl">
        <div className="inline-flex rounded-full border border-[#f4c542]/30 bg-[#f4c542]/10 px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-[.18em] text-[#f4c542]">{titles[module].eyebrow} · Synthetic dataset {demoSeedVersion}</div>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight md:text-3xl">{titles[module].title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">{titles[module].description}</p>
      </div>
    </section>
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
      <span><strong>MODE UJI ·</strong> Seluruh nama, kontak, dan catatan adalah data sintetis; bukan identitas atau catatan organisasi resmi.</span>
      <span className="rounded-full bg-white/80 px-3 py-1 font-bold">READ ONLY</span>
    </div>

    {module==="personel"&&<>
      <section className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <Stat label="Total personel contoh" value={String(demoPersonel.length)} detail="Direktori sintetis"/>
        <Stat label="Aktif" value={String(statusCounts.active)} detail="Status pada profil demo"/>
        <Stat label="Perlu verifikasi" value={String(statusCounts.review)} detail="Memerlukan pemeriksaan"/>
        <Stat label="Cuti / nonaktif" value={String(statusCounts.leave+statusCounts.inactive)} detail="Status administratif contoh"/>
      </section>
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 md:flex-row">
          <input aria-label="Cari personel demo" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} placeholder="Cari nama, ID, jabatan, bagian, atau wilayah..." className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-amber-500"/>
          <select aria-label="Filter status" value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}} className="rounded-xl border border-slate-200 px-4 py-3 text-sm">
            <option>Semua status</option><option>Aktif</option><option>Perlu verifikasi</option><option>Cuti</option><option>Nonaktif</option>
          </select>
          {(search||status!=="Semua status")&&<button type="button" onClick={resetFilters} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600">Reset</button>}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500"><tr>{["ID","Nama personel","Jabatan contoh","Biro","Bagian","Wilayah","Status"].map(x=><th key={x} className="px-4 py-3 font-bold">{x}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {visiblePeople.map(person=><tr key={person.id} className="hover:bg-slate-50/80">
                <td className="px-4 py-3 font-mono text-[11px] text-slate-400">{person.id}</td>
                <td className="px-4 py-3"><p className="font-semibold text-[#10213d]">{person.name}</p><p className="mt-0.5 text-[10px] text-slate-400">{person.email}</p></td>
                <td className="px-4 py-3 text-slate-600">{person.position}</td>
                <td className="px-4 py-3 text-slate-600">{person.unit}</td>
                <td className="max-w-[240px] px-4 py-3 text-xs text-slate-500">{person.section}</td>
                <td className="px-4 py-3 text-slate-600">{person.region}</td>
                <td className="px-4 py-3"><span className={"rounded-full px-2.5 py-1 text-[10px] font-bold "+(person.status==="Aktif"?"bg-emerald-50 text-emerald-700":person.status==="Nonaktif"?"bg-slate-100 text-slate-600":person.status==="Cuti"?"bg-sky-50 text-sky-700":"bg-amber-50 text-amber-800")}>{person.status}</span></td>
              </tr>)}
            </tbody>
          </table>
          {visiblePeople.length===0&&<p className="p-8 text-center text-sm text-slate-400">Personel tidak ditemukan. Ubah kata kunci atau filter.</p>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-xs text-slate-500">
          <span>Menampilkan {people.length?((page-1)*pageSize+1):0}–{Math.min(page*pageSize,people.length)} dari {people.length} hasil · {demoPersonel.length} profil sintetis</span>
          <div className="flex items-center gap-2"><button type="button" disabled={page<=1} onClick={()=>setPage(p=>Math.max(1,p-1))} className="rounded-lg border border-slate-200 bg-white px-3 py-2 disabled:opacity-40">Sebelumnya</button><span className="tabular-nums">{page}/{totalPages}</span><button type="button" disabled={page>=totalPages} onClick={()=>setPage(p=>Math.min(totalPages,p+1))} className="rounded-lg border border-slate-200 bg-white px-3 py-2 disabled:opacity-40">Berikutnya</button></div>
        </div>
      </section>
    </>}

    {module==="organisasi"&&<>
      <section className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <Stat label="Biro dikonfigurasi" value={String(organizationBureaus.length)} detail="Konfigurasi prototipe"/>
        <Stat label="Bagian" value={String(organizationBureaus.reduce((n,b)=>n+b.sections.length,0))} detail="Unit turunan"/>
        <Stat label="Personel contoh" value={String(demoPersonel.length)} detail="Distribusi sintetis"/>
        <Stat label="Posisi pimpinan inti" value={String(coreLeadershipPositions.length)} detail={additionalOrganizationUnits.length+" unit pendukung tambahan"}/>
      </section>
      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(280px,.7fr)]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#a17c19]">Organization map</p><h2 className="mt-1 text-lg font-bold text-[#10213d]">Peta unit kerja</h2><p className="mt-1 text-xs text-slate-500">Pilih biro untuk melihat bagian dan sebaran staf contoh.</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {organizationBureaus.map((bureau,index)=><button key={bureau.name} type="button" onClick={()=>setSelected(index)} className={"rounded-xl border p-4 text-left transition "+(selected===index?"border-[#b48b1f] bg-amber-50/70":"border-slate-200 hover:bg-slate-50")}>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Biro {String(index+1).padStart(2,"0")}</span><span className="mt-1 block text-sm font-bold text-[#10213d]">{bureau.name}</span>
              <span className="mt-2 block text-xs text-slate-500">{bureau.sections.length} bagian · {demoPersonel.filter(p=>p.unit===bureau.name).length} profil contoh</span>
              <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-gradient-to-r from-[#17365f] to-[#d4aa36]" style={{width:(demoPersonel.filter(p=>p.unit===bureau.name).length/Math.max(1,demoPersonel.length)*100)+"%"}}/></span>
            </button>)}
          </div>
        </div>
        <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#a17c19]">Unit detail</p>
          {selectedBureau===null?<div className="mt-4"><p className="text-sm font-semibold text-[#10213d]">Pilih salah satu biro</p><p className="mt-2 text-xs leading-5 text-slate-500">Bagian, jumlah personel, dan status akan ditampilkan.</p></div>:<>
            <h3 className="mt-2 font-bold text-[#10213d]">{selectedBureau.name}</h3>
            <p className="mt-1 text-xs text-slate-500">{selectedPeople.length} profil personel sintetis pada unit ini</p>
            <ul className="mt-3 space-y-2">{selectedBureau.sections.map(section=><li key={section} className="rounded-lg bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-700"><span className="block font-semibold">{section}</span><span className="mt-1 block text-[10px] text-slate-400">{selectedPeople.filter(person=>person.section===section).length} personel contoh</span></li>)}</ul>
          </>}
          <p className="mt-5 border-t border-slate-100 pt-3 text-[10px] leading-4 text-amber-800">Struktur dan pembagian personel hanya untuk prototipe; bukan pengganti SK atau dokumen pengesahan organisasi.</p>
        </aside>
      </section>
    </>}

    {module==="academy"&&<>
      <section className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <Stat label="Program contoh" value={String(demoTrainingPrograms.length)} detail="Katalog demo"/>
        <Stat label="Kapasitas peserta" value={totalParticipants.toLocaleString("id-ID")} detail="Akumulasi kapasitas simulasi"/>
        <Stat label="Rata-rata progres" value={averageProgress+"%"} detail="Rata-rata semua program"/>
        <Stat label="Selesai" value={String(demoTrainingPrograms.filter(p=>p.status==="Selesai").length)} detail="Status program demo"/>
      </section>
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 md:flex-row">
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cari program, kategori, atau ID..." className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm"/>
          <select value={status} onChange={e=>setStatus(e.target.value)} className="rounded-xl border border-slate-200 px-4 py-3 text-sm"><option>Semua status</option>{["Berlangsung","Pendaftaran","Direncanakan","Selesai"].map(x=><option key={x}>{x}</option>)}</select>
        </div>
        <div className="grid gap-4 p-4 lg:grid-cols-2">
          {programs.map(program=><article key={program.id} className="rounded-xl border border-slate-200 p-4">
            <div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-widest text-[#a17c19]">{program.type} · {program.id}</p><h3 className="mt-2 font-bold text-[#10213d]">{program.title}</h3><p className="mt-1 text-xs text-slate-500">{new Date(program.date+"T00:00:00").toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"})} · {program.people} kapasitas peserta</p></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold">{program.status}</span></div>
            <div className="mt-4 flex items-center justify-between text-xs"><span className="text-slate-500">Progres pelaksanaan contoh</span><strong className="text-[#10213d]">{program.progress}%</strong></div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-[#17365f] to-[#d4aa36]" style={{width:program.progress+"%"}}/></div>
          </article>)}
        </div>
        {programs.length===0&&<p className="p-8 text-center text-sm text-slate-400">Program tidak ditemukan.</p>}
        <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-xs text-slate-400">Jadwal dan peserta adalah data sintetis untuk demonstrasi, bukan daftar pelatihan yang terdaftar resmi.</div>
      </section>
    </>}
  </div>;
}
