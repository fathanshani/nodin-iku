"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAdmin, getToken } from "@/lib/useAdmin";

type V = { id: number; note: string | null; created_at: string };

// Halaman uji: memastikan login + hak admin + akses tulis berfungsi.
// Editor tabel IKU/satker/tembusan dibangun di atas halaman ini.
export default function AdminHome() {
  const router = useRouter();
  const { state, signOut } = useAdmin();
  const [versions, setVersions] = useState<V[]>([]);

  useEffect(() => { if (state.status === "out") router.replace("/admin/login"); }, [state.status, router]);

  useEffect(() => {
    if (state.status !== "admin") return;
    (async () => {
      const token = await getToken();
      const r = await fetch("/api/admin/config", { headers: { Authorization: `Bearer ${token}` } });
      const j = await r.json();
      setVersions(j.versions ?? []);
    })();
  }, [state.status]);

  if (state.status === "loading" || state.status === "out") return <p className="p-6">Memuat...</p>;
  if (state.status === "denied")
    return <main className="p-6"><p>Akun {state.email} bukan admin.</p><button onClick={signOut} className="mt-3 underline">Keluar</button></main>;

  return (
    <main className="mx-auto max-w-3xl p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Admin</h1>
        <div className="text-sm">{state.email} · <button onClick={signOut} className="underline">Keluar</button></div>
      </div>
      <h2 className="mt-6 font-medium">Riwayat versi</h2>
      <ul className="mt-2 text-sm">
        {versions.map((v) => (
          <li key={v.id}>#{v.id} · {new Date(v.created_at).toLocaleString("id-ID")} · {v.note ?? "-"}</li>
        ))}
      </ul>
    </main>
  );
}