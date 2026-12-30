"use client";

import { useActionState } from "react";
import { signIn } from "@/app/actions/auth";

export function SaksiLoginForm() {
  const [state, formAction, pending] = useActionState(signIn, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="redirectTo" value="/saksi" />
      <label className="block"><span className="mb-2 block text-xs font-semibold text-[#DCE6F2]">Email atau username</span><input name="email" type="text" autoComplete="username" required placeholder="Masukkan akun Anda" className="min-h-12 w-full rounded-xl border border-[#304966] bg-[#091A2F] px-3.5 py-3 text-sm text-white outline-none placeholder:text-[#7186A0] focus:border-[#D7B653]" /></label>
      <label className="block"><span className="mb-2 block text-xs font-semibold text-[#DCE6F2]">Kata sandi</span><input name="password" type="password" autoComplete="current-password" required placeholder="Masukkan kata sandi" className="min-h-12 w-full rounded-xl border border-[#304966] bg-[#091A2F] px-3.5 py-3 text-sm text-white outline-none placeholder:text-[#7186A0] focus:border-[#D7B653]" /></label>
      {state?.error && <p role="alert" className="text-sm text-rose-300">{state.error}</p>}
      <button type="submit" disabled={pending} className="min-h-12 w-full rounded-xl bg-[#D7B653] px-4 py-3 text-sm font-extrabold text-[#071426] disabled:opacity-60">{pending ? "Memeriksa akun..." : "Masuk ke Aplikasi Saksi"}</button>
    </form>
  );
}
