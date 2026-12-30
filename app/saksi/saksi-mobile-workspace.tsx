"use client";

import { useState, type FormEvent } from "react";

type View = "home" | "report" | "guide" | "help";

const cards = [
  { id: "attendance", title: "Konfirmasi Kehadiran", detail: "Beritahu operator bahwa Anda sudah tiba di lokasi tugas.", symbol: "✓", color: "text-emerald-300 bg-emerald-400/15" },
  { id: "report", title: "Kirim Laporan", detail: "Sampaikan informasi atau kendala selama bertugas.", symbol: "▤", color: "text-sky-300 bg-sky-400/15" },
  { id: "guide", title: "Panduan Bertugas", detail: "Lihat langkah sederhana menggunakan aplikasi.", symbol: "?", color: "text-amber-200 bg-amber-300/15" },
  { id: "help", title: "Hubungi Operator", detail: "Minta bantuan tentang akun atau penugasan.", symbol: "☎", color: "text-rose-300 bg-rose-400/15" },
] as const;

export function SaksiMobileWorkspace({ email }: { email: string }) {
  const [view, setView] = useState<View>("home");
  const [notice, setNotice] = useState("");
  const [category, setCategory] = useState("Kendala penugasan");
  const [description, setDescription] = useState("");

  function selectAction(id: (typeof cards)[number]["id"]) {
    setNotice("");
    if (id === "attendance") {
      setNotice("Pratinjau: konfirmasi kehadiran belum dikirim. Fitur akan aktif setelah integrasi data saksi diselesaikan.");
    } else {
      setView(id);
    }
  }

  function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(description.trim()
      ? "Pratinjau saja: laporan belum dikirim atau disimpan ke database produksi."
      : "Tuliskan keterangan singkat sebelum melanjutkan.");
    if (description.trim()) setDescription("");
  }

  return (
    <div className="mx-auto w-full max-w-[520px] px-4 pb-28 pt-5 sm:px-6">
      <div className="mb-5 rounded-2xl border border-[#D7B653]/25 bg-[#D7B653]/[.08] px-4 py-3">
        <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[.13em] text-[#E8CA78]"><span className="h-2 w-2 rounded-full bg-[#D7B653]" />Pratinjau antarmuka saksi</p>
        <p className="mt-1 text-xs leading-5 text-[#C2CFDE]">Tombol dan formulir saat ini masih simulasi. Belum ada kehadiran atau laporan yang dikirim ke database produksi.</p>
      </div>

      {view === "home" && <>
        <section className="mb-5">
          <p className="text-sm text-[#AFC0D4]">Selamat bertugas</p>
          <h1 className="mt-1 text-[27px] font-extrabold tracking-tight text-white">Halo, Saksi!</h1>
          <p className="mt-2 text-sm leading-6 text-[#AFC0D4]">Pilih kegiatan yang ingin Anda lakukan. Ikuti instruksi dari koordinator atau operator.</p>
        </section>

        <section className="mb-5 rounded-2xl border border-[#2B4565] bg-gradient-to-br from-[#142B47] to-[#0D1D32] p-4 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#D7B653]">Penugasan saya</p><h2 className="mt-1 text-lg font-bold text-white">Informasi TPS</h2></div>
            <span className="rounded-full border border-[#D7B653]/30 bg-[#D7B653]/10 px-3 py-1 text-[10px] font-bold text-[#E8CA78]">Menunggu integrasi</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-white/10 bg-black/10 p-3"><p className="text-[10px] text-[#91A5BC]">Wilayah tugas</p><p className="mt-1 text-sm font-semibold text-white">Belum tersedia</p></div>
            <div className="rounded-xl border border-white/10 bg-black/10 p-3"><p className="text-[10px] text-[#91A5BC]">Nomor TPS</p><p className="mt-1 text-sm font-semibold text-white">Belum ditetapkan</p></div>
          </div>
          <p className="mt-3 text-xs leading-5 text-[#9FB0C4]">Informasi penugasan akan muncul setelah operator menetapkan TPS untuk akun Anda.</p>
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-bold text-white">Apa yang ingin Anda lakukan?</h2><span className="text-[10px] text-[#8298B1]">Menu utama</span></div>
          <div className="grid grid-cols-2 gap-3">
            {cards.map((card) => <button key={card.id} type="button" onClick={() => selectAction(card.id)} className="min-h-[142px] rounded-2xl border border-[#2B4565] bg-[#10243D] p-4 text-left transition hover:border-[#D7B653]/55 hover:bg-[#142B47] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E8CA78]">
              <span className={"mb-3 flex h-11 w-11 items-center justify-center rounded-xl text-xl font-black " + card.color}>{card.symbol}</span>
              <span className="block text-sm font-bold leading-5 text-white">{card.title}</span>
              <span className="mt-1.5 block text-[11px] leading-4 text-[#9FB0C4]">{card.detail}</span>
            </button>)}
          </div>
        </section>
        {notice && <Notice text={notice} />}
        <section className="mt-5 rounded-2xl border border-[#2B4565] bg-[#0C1D32] p-4">
          <div className="flex gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D7B653]/15 text-lg text-[#E8CA78]">i</span><div><h3 className="text-sm font-bold text-white">Butuh bantuan?</h3><p className="mt-1 text-xs leading-5 text-[#9FB0C4]">Hubungi koordinator atau operator yang memberikan akun dan penugasan kepada Anda.</p></div></div>
        </section>
      </>}

      {view === "report" && <section>
        <Back onClick={() => { setView("home"); setNotice(""); }} />
        <h1 className="text-2xl font-extrabold text-white">Kirim Laporan</h1>
        <p className="mt-2 text-sm leading-6 text-[#AFC0D4]">Pilih jenis laporan dan jelaskan kondisi secara singkat, jelas, dan sesuai fakta yang Anda lihat.</p>
        <form onSubmit={submitReport} className="mt-5 space-y-4 rounded-2xl border border-[#2B4565] bg-[#10243D] p-4">
          <label className="block"><span className="mb-2 block text-xs font-semibold text-[#DCE6F2]">Jenis laporan</span><select value={category} onChange={(e) => setCategory(e.target.value)} className="min-h-12 w-full rounded-xl border border-[#304966] bg-[#091A2F] px-3 text-sm text-white"><option>Kendala penugasan</option><option>Kehadiran</option><option>Kondisi lokasi TPS</option><option>Dokumentasi</option><option>Permintaan bantuan</option><option>Lainnya</option></select></label>
          <label className="block"><span className="mb-2 block text-xs font-semibold text-[#DCE6F2]">Keterangan</span><textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={5} placeholder="Tuliskan apa yang terjadi..." className="w-full rounded-xl border border-[#304966] bg-[#091A2F] px-3 py-3 text-sm text-white placeholder:text-[#7186A0]" /></label>
          <button type="submit" className="min-h-12 w-full rounded-xl bg-[#D7B653] px-4 py-3 text-sm font-extrabold text-[#071426]">Tinjau Laporan</button>
          {notice && <Notice text={notice} />}
          <p className="text-[11px] leading-5 text-[#8298B1]">Formulir ini masih contoh. Lampiran foto dan pengiriman laporan ke operator akan ditambahkan pada tahap integrasi.</p>
        </form>
      </section>}

      {view === "guide" && <section>
        <Back onClick={() => setView("home")} /><h1 className="text-2xl font-extrabold text-white">Panduan Bertugas</h1>
        <p className="mt-2 text-sm leading-6 text-[#AFC0D4]">Gunakan aplikasi untuk kebutuhan penugasan dan pelaporan yang diberikan kepada Anda.</p>
        <div className="mt-5 space-y-3">
          {[
            ["Periksa penugasan", "Pastikan wilayah dan nomor TPS pada akun sesuai dengan informasi dari koordinator."],
            ["Konfirmasi kehadiran", "Gunakan menu kehadiran setelah Anda berada di lokasi penugasan."],
            ["Kirim laporan", "Tuliskan informasi secara faktual, singkat, dan sesuai kejadian yang Anda saksikan."],
            ["Minta bantuan", "Hubungi operator jika penugasan tidak sesuai, akun bermasalah, atau aplikasi tidak dapat digunakan."],
          ].map(([title, body], i) => <div key={title} className="flex gap-3 rounded-2xl border border-[#2B4565] bg-[#10243D] p-4"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#D7B653] text-sm font-black text-[#071426]">{i + 1}</span><div><h2 className="text-sm font-bold text-white">{title}</h2><p className="mt-1 text-xs leading-5 text-[#AFC0D4]">{body}</p></div></div>)}
        </div>
      </section>}

      {view === "help" && <section>
        <Back onClick={() => setView("home")} /><h1 className="text-2xl font-extrabold text-white">Bantuan Operator</h1>
        <p className="mt-2 text-sm leading-6 text-[#AFC0D4]">Hubungi koordinator atau operator yang membagikan akun dan penugasan kepada Anda.</p>
        <div className="mt-5 rounded-2xl border border-[#2B4565] bg-[#10243D] p-4"><h2 className="text-sm font-bold text-white">Siapkan informasi berikut</h2><ul className="mt-3 space-y-2 text-xs leading-5 text-[#AFC0D4]"><li>• Nama yang terdaftar pada akun.</li><li>• Wilayah dan nomor TPS sesuai surat penugasan.</li><li>• Ceritakan kendala dan kapan terjadi.</li></ul></div>
        <div className="mt-3 rounded-2xl border border-[#D7B653]/25 bg-[#D7B653]/[.08] p-4 text-xs leading-5 text-[#E8D59A]">Jangan membagikan kata sandi atau kode verifikasi kepada siapa pun.</div>
      </section>}

      <p className="mt-8 text-center text-[10px] text-[#7186A0]">Akun: {email || "Pengguna Saksi"} · BSNPG ONE Saksi</p>
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#29415F] bg-[#09182A]/95 px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-2 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[520px] items-center justify-around">
          <BottomNav active={view === "home"} label="Beranda" icon="⌂" onClick={() => { setView("home"); setNotice(""); }} />
          <BottomNav active={view === "report"} label="Laporan" icon="▤" onClick={() => { setView("report"); setNotice(""); }} />
          <BottomNav active={view === "guide"} label="Panduan" icon="?" onClick={() => { setView("guide"); setNotice(""); }} />
          <BottomNav active={view === "help"} label="Bantuan" icon="☎" onClick={() => { setView("help"); setNotice(""); }} />
        </div>
      </nav>
    </div>
  );
}

function Back({ onClick }: { onClick: () => void }) {
  return <button type="button" onClick={onClick} className="mb-4 text-sm font-semibold text-[#E8CA78]">← Kembali ke beranda</button>;
}
function BottomNav({ active, label, icon, onClick }: { active: boolean; label: string; icon: string; onClick: () => void }) {
  return <button type="button" onClick={onClick} className={"flex min-w-[64px] flex-col items-center gap-1 rounded-xl px-3 py-2 text-[10px] font-semibold " + (active ? "text-[#E8CA78]" : "text-[#8FA2B8]")}><span className="text-xl leading-5">{icon}</span>{label}</button>;
}
function Notice({ text }: { text: string }) {
  return <div role="status" className="mt-4 rounded-xl border border-[#D7B653]/30 bg-[#D7B653]/[.10] px-4 py-3 text-xs leading-5 text-[#E8D59A]">{text}</div>;
}
