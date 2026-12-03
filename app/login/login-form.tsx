"use client";
import { useActionState } from "react";
import { signIn } from "@/app/actions/auth";

export function LoginForm({ demoEnabled = false }: { demoEnabled?: boolean }) {
  const [state, formAction, pending] = useActionState(signIn, undefined);
  return (
    <form action={formAction} className="space-y-5">
      <div>
        <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-700">Email atau username</label>
        <input id="email" name="email" type="text" autoComplete="username" required placeholder="Email organisasi atau admin"
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#a67c00] focus:ring-4 focus:ring-[#f4c542]/15" />
      </div>
      <div>
        <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-700">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required placeholder="Masukkan kata sandi"
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#a67c00] focus:ring-4 focus:ring-[#f4c542]/15" />
      </div>
      {demoEnabled && <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-950">
        <p className="font-bold">Akun uji terbatas</p>
        <p>Username: <strong>admin</strong> · Password: <strong>admin</strong></p>
        <p className="mt-1 text-amber-800">Hanya untuk mencoba tampilan dan data simulasi. Tidak memiliki akses ke data Supabase atau perubahan organisasi.</p>
      </div>}
      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <button type="submit" disabled={pending}
        className="w-full rounded-xl bg-[#101c35] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/10 transition hover:bg-[#1b2d50] disabled:cursor-not-allowed disabled:opacity-60">
        {pending ? "Memeriksa akses…" : "Masuk ke BSNPG ONE"}
      </button>
    </form>
  );
}
