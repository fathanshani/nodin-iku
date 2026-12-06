"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserRound, Lock } from "lucide-react";
import AppShell from "@/components/AppShell";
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
    <AppShell title="Masuk Admin" hero="admin">
      <main className="relative z-[1] mx-auto max-w-md px-3 pb-24 pt-6">
        <form onSubmit={submit} className="flex flex-col gap-4 rounded-2xl border border-line bg-card p-6 shadow-card">
          <h2 className="text-xl font-bold">Masuk Admin</h2>
          <div className="relative"><UserRound size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-pri" />
            <input type="text" required autoComplete="username" autoCapitalize="none" placeholder="Username" value={email} onChange={(e) => setEmail(e.target.value)} className="fld pl-10" /></div>
          <div className="relative"><Lock size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-pri" />
            <input type="password" required autoComplete="current-password" placeholder="Kata sandi" value={password} onChange={(e) => setPassword(e.target.value)} className="fld pl-10" /></div>
          {err && <p role="alert" className="text-sm text-bad">{err}</p>}
          <button disabled={busy} className="btn-pri">{busy ? "Memeriksa..." : "Masuk"}</button>
        </form>
      </main>
    </AppShell>
  );
}
