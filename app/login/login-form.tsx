"use client";
import { useActionState } from "react";
import { signIn } from "@/app/actions/auth";

export function LoginForm({ demoEnabled = false }: { demoEnabled?: boolean }) {
  const [state, formAction, pending] = useActionState(signIn, undefined);
  return (
    <form action={formAction} className="space-y-5">
      <div>
        <label htmlFor="email" className="mb-2 block text-xs font-semibold text-[#D1DCE9]">Email atau username</label>
        <input id="email" name="email" type="text" autoComplete="username" required placeholder="Email organisasi atau admin"
          className="min-h-11 w-full rounded-[10px] border border-[#304966] bg-[#0A1B30] px-3.5 py-3 text-sm text-[#F0F4FA] outline-none transition placeholder:text-[#7F93AB] focus:border-[#B8912B] focus:ring-2 focus:ring-[#806B39]" />
      </div>
      <div>
        <label htmlFor="password" className="mb-2 block text-xs font-semibold text-[#D1DCE9]">Kata sandi</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required placeholder="Masukkan kata sandi"
          className="min-h-11 w-full rounded-[10px] border border-[#304966] bg-[#0A1B30] px-3.5 py-3 text-sm text-[#F0F4FA] outline-none transition placeholder:text-[#7F93AB] focus:border-[#B8912B] focus:ring-2 focus:ring-[#806B39]" />
      </div>
      {demoEnabled && <div className="rounded-xl border border-[#806B39] bg-[#28251B] px-4 py-3 text-xs leading-5 text-[#E7D49D]">
        <p className="font-bold">Akun uji terbatas</p>
        <p>Username: <strong>admin</strong> · Password: <strong>admin</strong></p>
        <p className="mt-1 text-[#E7C66B]">Hanya untuk mencoba tampilan dan data simulasi. Tidak memiliki akses ke data Supabase atau perubahan organisasi.</p>
      </div>}
      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <button type="submit" disabled={pending}
        className="min-h-11 w-full rounded-[10px] border border-[#D7B653] bg-[#D7B653] px-4 py-3 text-sm font-extrabold text-[#0B1B30] shadow-sm transition hover:bg-[#E8CA78] disabled:cursor-not-allowed disabled:opacity-60">
        {pending ? "Memeriksa akses…" : "Masuk ke BSNPG ONE"}
      </button>
    </form>
  );
}
