"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createDemoSessionToken, DEMO_SESSION_COOKIE, isDemoLoginEnabled, verifyDemoSession } from "@/lib/demo-auth";

type SignInState = { error: string } | undefined;

export async function signIn(_previousState: SignInState, formData: FormData): Promise<SignInState> {
  const requestedRedirect = formData.get("redirectTo");
  const redirectPath = requestedRedirect === "/saksi" ? "/saksi" : "/";
  const username = formData.get("email");
  const password = formData.get("password");
  if (typeof username !== "string" || !username.trim() || typeof password !== "string" || !password) {
    return { error: "Masukkan email/username dan kata sandi." };
  }

  const loginName = username.trim();
  const demoUsername = process.env.BSNPG_DEMO_USERNAME || "admin";
  const demoPassword = process.env.BSNPG_DEMO_PASSWORD || "admin";
  if (isDemoLoginEnabled()) {
    if (loginName.toLowerCase() !== demoUsername.toLowerCase() || password !== demoPassword) {
      return { error: "Preview ini hanya menerima akun uji yang ditampilkan pada halaman masuk." };
    }
    const store = await cookies();
    store.set(DEMO_SESSION_COOKIE, createDemoSessionToken(), {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax",
      path: "/", maxAge: 60 * 60 * 8,
    });
    redirect(redirectPath);
  }

  if (loginName.toLowerCase() === demoUsername.toLowerCase()) {
    return { error: "Akun uji tidak aktif atau kredensial tidak sesuai." };
  }

  const store = await cookies();
  store.delete(DEMO_SESSION_COOKIE);
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: loginName, password });
  if (error) return { error: "Email atau kata sandi tidak dapat digunakan untuk masuk." };
  redirect(redirectPath);
}

export async function signOut() {
  const store = await cookies();
  const wasDemoSession = verifyDemoSession(store.get(DEMO_SESSION_COOKIE)?.value) !== null;
  store.delete(DEMO_SESSION_COOKIE);
  if (!wasDemoSession) {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error("Tidak dapat keluar. Silakan coba lagi.");
  }
  redirect("/login");
}


export async function signOutSaksi() {
  const store = await cookies();
  const wasDemoSession = verifyDemoSession(store.get(DEMO_SESSION_COOKIE)?.value) !== null;
  store.delete(DEMO_SESSION_COOKIE);
  if (!wasDemoSession) {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error("Tidak dapat keluar. Silakan coba lagi.");
  }
  redirect("/saksi/login");
}
