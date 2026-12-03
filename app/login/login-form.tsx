"use client";
import { useActionState } from "react";
import { signIn } from "@/app/actions/auth";

export function LoginForm({ demoEnabled = false }: { demoEnabled?: boolean }) {
  const [state, formAction, pending] = useActionState(signIn, undefined);
  return (
    <form action={formAction} className="space-y-5">
      <div>
        <label htmlFor="email" className="mb-2 block text-xs font-semibold text-[#344256]">Email atau username</label>
        <input id="email" name="email" type="text" autoComplete="username" required placeholder="Email organisasi atau admin"
          className="min-h-11 w-full rounded-[10px] border border-[#E3E8EF] bg-white px-3.5 py-3 text-sm text-[#17243A] outline-none transition placeholder:text-[#8995A6] focus:border-[#B8912B] focus:ring-2 focus:ring-[#FBF7E9]" />
      </div>
      <div>
        <label htmlFor="password" className="mb-2 block text-xs font-semibold text-[#344256]">Kata sandi</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required placeholder="Masukkan kata sandi"
          className="min-h-11 w-full rounded-[10px] border border-[#E3E8EF] bg-white px-3.5 py-3 text-sm text-[#17243A] outline-none transition placeholder:text-[#8995A6] focus:border-[#B8912B] focus:ring-2 focus:ring-[#FBF7E9]" />
      </div>
      {demoEnabled && <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-950">
        <p className="font-bold">Akun uji terbatas</p>
        <p>Username: <strong>admin</strong> · Password: <strong>admin</strong></p>
        <p className="mt-1 text-amber-800">Hanya untuk mencoba tampilan dan data simulasi. Tidak memiliki akses ke data Supabase atau perubahan organisasi.</p>
      </div>}
      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <button type="submit" disabled={pending}
        className="min-h-11 w-full rounded-[10px] border border-[#10213D] bg-[#10213D] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#193456] disabled:cursor-not-allowed disabled:opacity-60">
        {pending ? "Memeriksa akses…" : "Masuk ke BSNPG ONE"}
      </button>
    </form>
  );
}
