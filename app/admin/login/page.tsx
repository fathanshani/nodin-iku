"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

// Supabase Auth mewajibkan format email. Agar admin cukup mengetik username,
// username otomatis dilengkapi domain internal ini (akun dibuat dengan email yang sama).
const DOMAIN = "@admin.nodin.local";

// Agar tombol tidak "Memeriksa..." selamanya bila Supabase tidak menjawab.
function withTimeout<T>(p: PromiseLike<T>, ms = 15000): Promise<T> {
  return Promise.race([
    Promise.resolve(p),
    new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), ms)),
  ]);
}

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(""); setBusy(true);
    let error, ok, rpcErr;
    try {
      ({ error } = await withTimeout(supabase.auth.signInWithPassword({
        email: email.includes("@") ? email.trim() : email.trim().toLowerCase() + DOMAIN,
        password,
      })));
      if (!error) ({ data: ok, error: rpcErr } = await withTimeout(supabase.rpc("is_admin")));
    } catch {
      setBusy(false);
      let host = "(URL belum terisi)";
      try { host = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").host; } catch {}
      return setErr(`Tidak ada respons dari Supabase (${host}). Periksa SUPABASE_URL dan koneksi internet, lalu lihat tab Network di browser.`);
    }
    if (error) {
      setBusy(false);
      const m = error.message.toLowerCase();
      if (m.includes("invalid login")) return setErr("Username atau kata sandi salah.");
      if (m.includes("not confirmed")) return setErr("Akun belum dikonfirmasi di Supabase (Authentication > Users > Confirm user).");
      return setErr(`Gagal masuk: ${error.message}`);
    }
    if (rpcErr) {
      await supabase.auth.signOut();
      setBusy(false);
      return setErr(`Gagal memeriksa hak admin: ${rpcErr.message} (apakah supabase-setup.sql sudah dijalankan?)`);
    }
    if (!ok) {
      await supabase.auth.signOut();
      setBusy(false);
      return setErr("Akun ini tidak memiliki akses admin.");
    }
    router.replace("/admin");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
      <h1 className="text-xl font-semibold">Masuk Admin</h1>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <input type="text" required autoComplete="username" autoCapitalize="none" placeholder="Username" value={email}
          onChange={(e) => setEmail(e.target.value)} className="rounded border px-3 py-2 dark:bg-transparent" />
        <input type="password" required autoComplete="current-password" placeholder="Kata sandi" value={password}
          onChange={(e) => setPassword(e.target.value)} className="rounded border px-3 py-2 dark:bg-transparent" />
        {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
        <button disabled={busy} className="rounded bg-blue-600 px-3 py-2 text-white disabled:opacity-60">
          {busy ? "Memeriksa..." : "Masuk"}
        </button>
      </form>
    </main>
  );
}