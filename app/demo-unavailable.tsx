import Link from "next/link";

export function DemoUnavailable({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <section className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#9a7928]">Workspace belum diaktifkan</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#17243a]">{title}</h1>
      <p className="mt-3 text-sm leading-6 text-slate-600">{description}</p>
      <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-5 text-slate-600">
        Fitur ini masih berada pada tahap prototipe berbasis data simulasi. Akun
        terintegrasi tidak akan menampilkan dataset contoh. Integrasi database
        dan akses operasional akan ditentukan pada fase berikutnya.
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link className="rounded-lg bg-[#10213d] px-4 py-2.5 text-xs font-semibold text-white" href="/">
          Kembali ke Command Center
        </Link>
        <Link className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700" href="/organisasi">
          Buka Organisasi
        </Link>
      </div>
    </section>
  );
}
