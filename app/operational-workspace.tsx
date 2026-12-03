"use client";

import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { activityCategories, reportCategories, documentCategories, activityStatusStyles, reportStatusStyles } from "@/lib/master-data";
import { Button, EmptyState, IconActionButton, MetricCard, PageHeader, SectionCard, StatusBadge } from "@/components/ui";

type Activity = { id:string; title:string; category:string; activity_date:string|null; location:string|null; status:string; summary:string|null; };
type Report = { id:string; title:string; category:string; report_date:string; status:string; summary:string|null; content:string|null; activity_id:string|null; };
type DocumentRecord = { id:string; title:string; category:string; description:string|null; file_name:string; storage_path:string; mime_type:string|null; file_size:number|null; created_at:string; };
type Module = "kegiatan"|"laporan"|"dokumen";
type WorkspaceItem = Activity | Report | DocumentRecord;
const inputClass = "w-full rounded-[10px] border border-[#E3E8EF] bg-white px-3 py-2.5 text-sm text-[#17243A] outline-none transition placeholder:text-[#9AA5B4] focus:border-[#B8912B] focus:ring-2 focus:ring-[#FBF7E9]";
const csvSafe=(v:string)=> /^[=+@\-\t\r]/.test(v) ? "'"+v : v;
function csv(rows:string[][]){ return "\uFEFF"+rows.map(r=>r.map(v=>'"'+csvSafe(v).replaceAll('"','""')+'"').join(",")).join("\r\n"); }
function exportCsv(name:string,rows:string[][]){ const url=URL.createObjectURL(new Blob([csv(rows)],{type:"text/csv;charset=utf-8"})); const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000); }
export function OperationalWorkspace({module}:{module:Module}){
 const [activities,setActivities]=useState<Activity[]>([]); const [reports,setReports]=useState<Report[]>([]); const [docs,setDocs]=useState<DocumentRecord[]>([]);
 const [loading,setLoading]=useState(true); const [saving,setSaving]=useState(false); const [error,setError]=useState(""); const [notice,setNotice]=useState("");
 const [search,setSearch]=useState(""); const [categoryFilter,setCategoryFilter]=useState("Semua kategori"); const [statusFilter,setStatusFilter]=useState("Semua status"); const [editing,setEditing]=useState<string|null>(null); const [formOpen,setFormOpen]=useState(false);
 useEffect(()=>{let alive=true;
 const load=async()=>{try{
 if(module==="kegiatan"){const r=await supabase.from("activities").select("id,title,category,activity_date,location,status,summary").order("activity_date",{ascending:false});if(r.error)throw r.error;if(alive)setActivities(r.data??[]);}
 if(module==="laporan"){const a=await supabase.from("activities").select("id,title,category,activity_date,location,status,summary").order("activity_date",{ascending:false});if(a.error)throw a.error;if(alive)setActivities(a.data??[]);const r=await supabase.from("reports").select("id,title,category,report_date,status,summary,content,activity_id").order("report_date",{ascending:false});if(r.error)throw r.error;if(alive)setReports(r.data??[]);}
 if(module==="dokumen"){const r=await supabase.from("documents").select("id,title,category,description,file_name,storage_path,mime_type,file_size,created_at").order("created_at",{ascending:false});if(r.error)throw r.error;if(alive)setDocs(r.data??[]);}
 }catch(e){if(alive)setError(e instanceof Error?e.message:"Gagal memuat data.");}finally{if(alive)setLoading(false);}};void load();return()=>{alive=false};},[module]);
 const categoryOptions = module === "kegiatan" ? activityCategories : module === "laporan" ? reportCategories : documentCategories;
 const title=module==="kegiatan"?"Manajemen Kegiatan":module==="laporan"?"Pusat Laporan":"Repositori Dokumen";
 const sourceRows: WorkspaceItem[] = module==="kegiatan"?activities:module==="laporan"?reports:docs;
 const filtered=sourceRows.filter((item)=>{
   const query=search.trim().toLocaleLowerCase("id-ID");
   const matchesSearch=!query||JSON.stringify(item).toLocaleLowerCase("id-ID").includes(query);
   const matchesCategory=categoryFilter==="Semua kategori"||item.category===categoryFilter;
   const matchesStatus=statusFilter==="Semua status"||("status" in item&&item.status===statusFilter);
   return matchesSearch&&matchesCategory&&matchesStatus;
 });
 const statusOptions=module==="kegiatan"?["Direncanakan","Berlangsung","Selesai"]:module==="laporan"?["Draft","Ditinjau","Final"]:[];
 const statCards=module==="kegiatan"?[
   {label:"Total kegiatan",value:activities.length,detail:"Seluruh kegiatan"},
   {label:"Direncanakan",value:activities.filter(x=>x.status==="Direncanakan").length,detail:"Menunggu pelaksanaan"},
   {label:"Berlangsung",value:activities.filter(x=>x.status==="Berlangsung").length,detail:"Sedang berjalan"},
   {label:"Selesai",value:activities.filter(x=>x.status==="Selesai").length,detail:"Telah diselesaikan"},
 ]:module==="laporan"?[
   {label:"Total laporan",value:reports.length,detail:"Seluruh laporan"},
   {label:"Draft",value:reports.filter(x=>x.status==="Draft").length,detail:"Belum difinalisasi"},
   {label:"Ditinjau",value:reports.filter(x=>x.status==="Ditinjau").length,detail:"Dalam pemeriksaan"},
   {label:"Final",value:reports.filter(x=>x.status==="Final").length,detail:"Telah difinalisasi"},
 ]:[
   {label:"Total dokumen",value:docs.length,detail:"File tersimpan"},
   {label:"Kategori",value:new Set(docs.map(x=>x.category)).size,detail:"Kategori terpakai"},
 ];
 function reset(){setEditing(null);setFormOpen(false);}
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();if(saving)return;setSaving(true);setError("");setNotice("");const d=new FormData(e.currentTarget);
 try{
 if(module==="kegiatan"){const payload={title:String(d.get("title")).trim(),category:String(d.get("category")||"Umum"),activity_date:String(d.get("date")||"")||null,location:String(d.get("location")||"")||null,status:String(d.get("status")||"Direncanakan"),summary:String(d.get("summary")||"")||null};const q=editing?await supabase.from("activities").update(payload).eq("id",editing).select("id").maybeSingle():await supabase.from("activities").insert(payload).select("id").maybeSingle();if(q.error)throw q.error;if(!q.data)throw new Error("Tidak ada perubahan tersimpan.");}
 if(module==="laporan"){const payload={title:String(d.get("title")).trim(),category:String(d.get("category")||"Umum"),report_date:String(d.get("date")||new Date().toISOString().slice(0,10)),status:String(d.get("status")||"Draft"),summary:String(d.get("summary")||"")||null,content:String(d.get("content")||"")||null,activity_id:String(d.get("activity_id")||"")||null};const q=editing?await supabase.from("reports").update(payload).eq("id",editing).select("id").maybeSingle():await supabase.from("reports").insert(payload).select("id").maybeSingle();if(q.error)throw q.error;if(!q.data)throw new Error("Tidak ada perubahan tersimpan.");}
 if(module==="dokumen"){const metadata={title:String(d.get("title")).trim(),category:String(d.get("category")||"Dokumen"),description:String(d.get("description")||"")||null};if(editing){const q=await supabase.from("documents").update(metadata).eq("id",editing).select("id").maybeSingle();if(q.error)throw q.error;if(!q.data)throw new Error("Metadata dokumen tidak berhasil diperbarui.");}else{const file=d.get("file");if(!(file instanceof File)||file.size===0)throw new Error("Pilih file terlebih dahulu.");if(file.size>20*1024*1024)throw new Error("Ukuran file maksimal 20 MB.");const {data:user}=await supabase.auth.getUser();if(!user.user)throw new Error("Sesi login tidak valid.");const path=user.user.id+"/"+crypto.randomUUID()+"-"+file.name.replace(/[\\/]/g,"_");const upload=await supabase.storage.from("bsnpg-documents").upload(path,file,{upsert:false});if(upload.error)throw upload.error;const insert=await supabase.from("documents").insert({...metadata,file_name:file.name,storage_path:path,mime_type:file.type||null,file_size:file.size}).select("id").maybeSingle();if(insert.error||!insert.data){await supabase.storage.from("bsnpg-documents").remove([path]);if(insert.error)throw insert.error;throw new Error("Metadata dokumen gagal disimpan.");}}}
 setNotice(editing?"Perubahan berhasil disimpan.":"Data berhasil ditambahkan.");reset();const r=await supabase.from(module==="kegiatan"?"activities":module==="laporan"?"reports":"documents").select("*").order(module==="kegiatan"?"activity_date":module==="laporan"?"report_date":"created_at",{ascending:false});if(r.error)throw r.error;if(module==="kegiatan")setActivities(r.data as Activity[]);if(module==="laporan")setReports(r.data as Report[]);if(module==="dokumen")setDocs(r.data as DocumentRecord[]);
 }catch(err){setError(err instanceof Error?err.message:"Operasi gagal.");}finally{setSaving(false);}}
 async function completeActivity(item: Activity) {
  if (item.status === "Selesai") return;
  setError(""); setNotice("");
  try {
    const result = await supabase.from("activities").update({ status: "Selesai" }).eq("id", item.id).select("id").maybeSingle();
    if (result.error) throw result.error;
    if (!result.data) throw new Error("Status tidak berubah; periksa izin akses.");
    setActivities(current => current.map(activity => activity.id === item.id ? { ...activity, status: "Selesai" } : activity));
    setNotice("Kegiatan ditandai selesai.");
  } catch (error) {
    setError(error instanceof Error ? error.message : "Gagal memperbarui status kegiatan.");
  }
 }
 async function remove(item:WorkspaceItem){if(!window.confirm("Hapus data ini? Tindakan tidak dapat dibatalkan."))return;setError("");setNotice("");try{const r=await supabase.from(module==="kegiatan"?"activities":module==="laporan"?"reports":"documents").delete().eq("id",item.id).select("id").maybeSingle();if(r.error)throw r.error;if(!r.data)throw new Error("Data tidak terhapus; periksa izin akses.");if(module==="kegiatan")setActivities(v=>v.filter(x=>x.id!==item.id));if(module==="laporan")setReports(v=>v.filter(x=>x.id!==item.id));if(module==="dokumen"){setDocs(v=>v.filter(x=>x.id!==item.id));if("storage_path" in item){const storage=await supabase.storage.from("bsnpg-documents").remove([item.storage_path]);if(storage.error){setNotice("Metadata terhapus, tetapi file fisik belum terhapus. Hubungi administrator untuk pembersihan storage.");throw storage.error;}}}setNotice("Data berhasil dihapus.");}catch(e){setError(e instanceof Error?e.message:"Gagal menghapus data.");}}
 async function download(item:DocumentRecord){const r=await supabase.storage.from("bsnpg-documents").createSignedUrl(item.storage_path,60);if(r.error){setError(r.error.message);return;}window.open(r.data.signedUrl,"_blank","noopener,noreferrer");}
 function edit(item:Activity|Report){setEditing(item.id);setFormOpen(true);}
 function exportRows(){if(module==="kegiatan")exportCsv("bsnpg-kegiatan.csv",[["Judul","Kategori","Tanggal","Lokasi","Status","Ringkasan"],...(filtered as Activity[]).map(x=>[x.title,x.category,x.activity_date||"",x.location||"",x.status,x.summary||""])]);if(module==="laporan")exportCsv("bsnpg-laporan.csv",[["Judul","Kategori","Tanggal","Status","Ringkasan","Isi"],...(filtered as Report[]).map(x=>[x.title,x.category,x.report_date,x.status,x.summary||"",x.content||""])]);if(module==="dokumen")exportCsv("bsnpg-dokumen.csv",[["Judul","Kategori","Nama File","Deskripsi","Ukuran"],...(filtered as DocumentRecord[]).map(x=>[x.title,x.category,x.file_name,x.description||"",String(x.file_size||0)])]);}
 return (
  <div className="space-y-5">
    <PageHeader
      eyebrow="BSNPG DKI JAKARTA · MANAJEMEN OPERASIONAL"
      title={title}
      description={module==="kegiatan"?"Rencanakan, laksanakan, dan pantau kegiatan organisasi dalam satu daftar terstruktur.":module==="laporan"?"Kelola status laporan dan dokumentasi tindak lanjut berdasarkan data tersimpan.":"Temukan dan kelola metadata serta berkas dokumen organisasi."}
      actions={
        <>
          <Button variant="secondary" size="md" onClick={exportRows} title="Ekspor data sesuai filter">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/></svg>
            <span className="hidden sm:inline">Ekspor CSV</span><span className="sm:hidden">Ekspor</span>
          </Button>
          <Button size="md" onClick={()=>{setEditing(null);setFormOpen(true)}}>{module==="dokumen"?"＋ Upload dokumen":"＋ Tambah"}</Button>
        </>
      }
    />

    {error&&<div role="alert" className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-sm text-[#B42318]">{error}</div>}
    {notice&&<div role="status" className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF3] p-3 text-sm text-[#166534]">{notice}</div>}

    <section className={"grid grid-cols-2 gap-2 sm:gap-3 "+(statCards.length===2?"xl:grid-cols-2":"xl:grid-cols-4")}>
      {statCards.map((card,index)=><MetricCard key={card.label} label={card.label} value={card.value.toLocaleString("id-ID")} detail={card.detail} tone={index===0?"navy":index===1?"blue":index===2?"violet":"green"}/>)}
    </section>

    <SectionCard className="p-3 sm:p-4">
      <div className="grid gap-2 md:grid-cols-[minmax(220px,1fr)_minmax(160px,220px)_minmax(150px,190px)]">
        <label className="relative block"><span className="sr-only">Cari data</span><span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8995A6]">⌕</span><input className={inputClass+" pl-9"} value={search} onChange={e=>setSearch(e.target.value)} placeholder={module==="kegiatan"?"Cari kegiatan, lokasi, atau kategori…":module==="laporan"?"Cari laporan atau ringkasan…":"Cari nama dokumen atau file…"}/></label>
        <label><span className="sr-only">Filter kategori</span><select className={inputClass} value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option>Semua kategori</option>{categoryOptions.map(category=><option key={category}>{category}</option>)}</select></label>
        {statusOptions.length>0&&<label><span className="sr-only">Filter status</span><select className={inputClass} value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option>Semua status</option>{statusOptions.map(status=><option key={status}>{status}</option>)}</select></label>}
      </div>
      {(search||categoryFilter!=="Semua kategori"||statusFilter!=="Semua status")&&<div className="mt-3 flex items-center justify-between gap-2 text-xs text-[#617086]"><span>{filtered.length} hasil sesuai filter</span><button type="button" onClick={()=>{setSearch("");setCategoryFilter("Semua kategori");setStatusFilter("Semua status");}} className="font-semibold text-[#8A6B1D] hover:underline">Reset filter</button></div>}
    </SectionCard>

    {formOpen&&<SectionCard className="p-4 sm:p-5">
      <div className="mb-4 flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#8A6B1D]">{editing?"PERBARUI DATA":"ENTRI BARU"}</p><h2 className="mt-1 text-lg font-bold text-[#17243A]">{editing?"Edit":"Tambah"} {module==="kegiatan"?"Kegiatan":module==="laporan"?"Laporan":"Dokumen"}</h2></div><button type="button" onClick={reset} aria-label="Tutup formulir" className="rounded-lg px-2 py-1 text-xl text-[#8995A6] hover:bg-[#F1F5F9]">×</button></div>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs font-semibold text-[#475569] sm:col-span-2">Judul / nama<input className={inputClass+" mt-1.5"} name="title" placeholder="Masukkan judul" required defaultValue={editing?(module==="kegiatan"?activities.find(x=>x.id===editing)?.title:module==="laporan"?reports.find(x=>x.id===editing)?.title:docs.find(x=>x.id===editing)?.title):""}/></label>
        <label className="block text-xs font-semibold text-[#475569]">Kategori<select className={inputClass+" mt-1.5"} name="category" required defaultValue={editing?(module==="kegiatan"?activities.find(x=>x.id===editing)?.category:module==="laporan"?reports.find(x=>x.id===editing)?.category:docs.find(x=>x.id===editing)?.category)||"Lainnya":""}><option value="" disabled>Pilih kategori</option>{!categoryOptions.includes("Lainnya" as never)&&<option value="Lainnya">Lainnya</option>}{categoryOptions.map(category=><option key={category} value={category}>{category}</option>)}</select></label>
        {module==="kegiatan"&&<><label className="block text-xs font-semibold text-[#475569]">Tanggal<input type="date" name="date" className={inputClass+" mt-1.5"} defaultValue={editing?activities.find(x=>x.id===editing)?.activity_date||"":""}/></label><label className="block text-xs font-semibold text-[#475569]">Lokasi<input name="location" className={inputClass+" mt-1.5"} placeholder="Lokasi kegiatan" defaultValue={editing?activities.find(x=>x.id===editing)?.location||"":""}/></label><label className="block text-xs font-semibold text-[#475569]">Status<select name="status" className={inputClass+" mt-1.5"} defaultValue={editing?activities.find(x=>x.id===editing)?.status:"Direncanakan"}><option>Direncanakan</option><option>Berlangsung</option><option>Selesai</option></select></label><label className="block text-xs font-semibold text-[#475569] sm:col-span-2">Ringkasan<textarea name="summary" rows={3} className={inputClass+" mt-1.5"} placeholder="Ringkasan singkat" defaultValue={editing?activities.find(x=>x.id===editing)?.summary||"":""}/></label></>}
        {module==="laporan"&&<><label className="block text-xs font-semibold text-[#475569]">Kegiatan terkait<select name="activity_id" className={inputClass+" mt-1.5"} defaultValue={editing?reports.find(x=>x.id===editing)?.activity_id||"":""}><option value="">Tidak terkait kegiatan</option>{activities.map(a=><option key={a.id} value={a.id}>{a.title}</option>)}</select></label><label className="block text-xs font-semibold text-[#475569]">Tanggal<input type="date" name="date" className={inputClass+" mt-1.5"} defaultValue={editing?reports.find(x=>x.id===editing)?.report_date:new Date().toISOString().slice(0,10)}/></label><label className="block text-xs font-semibold text-[#475569]">Status<select name="status" className={inputClass+" mt-1.5"} defaultValue={editing?reports.find(x=>x.id===editing)?.status:"Draft"}><option>Draft</option><option>Ditinjau</option><option>Final</option></select></label><label className="block text-xs font-semibold text-[#475569] sm:col-span-2">Ringkasan<textarea name="summary" rows={2} className={inputClass+" mt-1.5"} placeholder="Ringkasan laporan" defaultValue={editing?reports.find(x=>x.id===editing)?.summary||"":""}/></label><label className="block text-xs font-semibold text-[#475569] sm:col-span-2">Isi laporan<textarea name="content" rows={5} className={inputClass+" mt-1.5"} placeholder="Tuliskan isi laporan" defaultValue={editing?reports.find(x=>x.id===editing)?.content||"":""}/></label></>}
        {module==="dokumen"&&<><label className="block text-xs font-semibold text-[#475569] sm:col-span-2">Deskripsi<textarea name="description" rows={3} className={inputClass+" mt-1.5"} placeholder="Deskripsi dokumen" defaultValue={editing?docs.find(x=>x.id===editing)?.description||"":""}/></label>{!editing&&<label className="block text-xs font-semibold text-[#475569] sm:col-span-2">Pilih file<input type="file" name="file" required className={inputClass+" mt-1.5"}/><span className="mt-1 block text-[10px] font-normal text-[#8995A6]">Maksimum 20 MB per file.</span></label>}</>}
        <div className="flex justify-end gap-2 border-t border-[#E3E8EF] pt-4 sm:col-span-2"><Button variant="secondary" onClick={reset}>Batal</Button><Button type="submit" disabled={saving}>{saving?"Menyimpan…":"Simpan"}</Button></div>
      </form>
    </SectionCard>}

    {loading?<SectionCard className="p-8 text-center text-sm text-[#617086]">Memuat data…</SectionCard>:error?<SectionCard className="p-8 text-center text-sm text-[#617086]"><EmptyState title="Data belum dapat dimuat" description="Periksa koneksi dan izin akses, lalu muat ulang halaman."/></SectionCard>:filtered.length===0?<EmptyState title="Belum ada data yang sesuai" description="Ubah filter atau tambahkan data baru untuk memulai." action={<Button size="sm" onClick={()=>{setEditing(null);setFormOpen(true)}}>＋ Tambah data</Button>}/>:(
      <>
        <div className="hidden overflow-hidden rounded-[16px] border border-[#E3E8EF] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.025)] md:block">
          <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-[#F8FAFC] text-[10px] font-bold uppercase tracking-[.12em] text-[#8995A6]"><tr><th className="px-4 py-3.5">{module==="kegiatan"?"Kegiatan":module==="laporan"?"Laporan":"Dokumen"}</th><th className="px-4 py-3.5">Kategori</th><th className="px-4 py-3.5">{module==="dokumen"?"File":"Tanggal"}</th>{module==="kegiatan"&&<th className="px-4 py-3.5">Lokasi</th>}{module!=="dokumen"&&<th className="px-4 py-3.5">Status</th>}<th className="px-4 py-3.5 text-right">Aksi</th></tr></thead>
            <tbody className="divide-y divide-[#EDF1F5]">
              {filtered.map((item:WorkspaceItem)=><tr key={item.id} className="transition-colors hover:bg-[#FAFBFD]">
                <td className="px-4 py-3.5"><p className="font-semibold text-[#17243A]">{item.title}</p>{"summary" in item&&item.summary&&<p className="mt-0.5 max-w-[400px] truncate text-[11px] text-[#8995A6]">{item.summary}</p>}</td>
                <td className="px-4 py-3.5 text-xs text-[#617086]">{item.category}</td>
                <td className="px-4 py-3.5 text-xs text-[#617086]">{"activity_date" in item?item.activity_date||"—":"report_date" in item?item.report_date:"file_name" in item?item.file_name:"—"}</td>
                {module==="kegiatan"&&<td className="px-4 py-3.5 text-xs text-[#617086]">{"location" in item?item.location||"—":"—"}</td>}
                {module!=="dokumen"&&<td className="px-4 py-3.5">{"status" in item&&<StatusBadge status={item.status}/>}</td>}
                <td className="px-4 py-3.5"><div className="flex items-center justify-end gap-2">
                  {module==="dokumen"?<><Button variant="secondary" size="sm" onClick={()=>{if("storage_path" in item){setEditing(item.id);setFormOpen(true);}}}>Edit</Button><Button variant="secondary" size="sm" onClick={()=>download(item as DocumentRecord)}>Unduh</Button></>:<Button variant="secondary" size="sm" onClick={()=>edit(item as Activity|Report)}>Edit</Button>}
                  {module==="kegiatan"&&"status" in item&&item.status!=="Selesai"&&<IconActionButton tone="success" label={"Tandai selesai: "+item.title} onClick={()=>void completeActivity(item as Activity)}><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg></IconActionButton>}
                  <IconActionButton tone="danger" label={"Hapus: "+item.title} onClick={()=>void remove(item)}><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></IconActionButton>
                </div></td>
              </tr>)}
            </tbody>
          </table></div>
        </div>

        <div className="grid gap-2 md:hidden">
          {filtered.map((item:WorkspaceItem)=><SectionCard key={item.id} className="p-4">
            <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[.12em] text-[#8A6B1D]">{item.category}</p><h3 className="mt-1 text-sm font-bold text-[#17243A]">{item.title}</h3></div>{"status" in item&&<StatusBadge status={item.status}/>}</div>
            <p className="mt-2 text-xs text-[#617086]">{"activity_date" in item?item.activity_date||"Tanggal belum ditentukan":"report_date" in item?item.report_date:"file_name" in item?item.file_name:""}</p>
            {"summary" in item&&item.summary&&<p className="mt-2 text-xs leading-5 text-[#617086]">{item.summary}</p>}
            <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-[#EDF1F5] pt-3">
              {module==="dokumen"?<><Button variant="secondary" size="sm" onClick={()=>{if("storage_path" in item){setEditing(item.id);setFormOpen(true);}}}>Edit</Button><Button variant="secondary" size="sm" onClick={()=>download(item as DocumentRecord)}>Unduh</Button></>:<Button variant="secondary" size="sm" onClick={()=>edit(item as Activity|Report)}>Edit</Button>}
              {module==="kegiatan"&&"status" in item&&item.status!=="Selesai"&&<IconActionButton tone="success" label="Tandai selesai" onClick={()=>void completeActivity(item as Activity)}><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg></IconActionButton>}
              <IconActionButton tone="danger" label="Hapus data" onClick={()=>void remove(item)}><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></IconActionButton>
            </div>
          </SectionCard>)}
        </div>
      </>
    )}
  </div>
 );
}
