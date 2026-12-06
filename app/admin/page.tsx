"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, LogOut } from "lucide-react";
import AppShell from "@/components/AppShell";
import { supabase } from "@/lib/supabase";
import { useAdmin, getToken } from "@/lib/useAdmin";
import { Config, validateConfig } from "@/lib/config";
import type { Edit } from "@/lib/configEdit";
import ProfilTab from "@/components/admin/ProfilTab";
import SatkerTab from "@/components/admin/SatkerTab";
import TembusanTab from "@/components/admin/TembusanTab";
import RiwayatTab from "@/components/admin/RiwayatTab";

const TABS = ["Profil & IKU", "Satker", "Tembusan", "Riwayat"] as const;
type Msg = { t: string; bad?: boolean; list?: string[] };

export default function AdminHome() {
  const router = useRouter();
  const { state, signOut } = useAdmin();
  const [cfg, setCfg] = useState<Config | null>(null);     // draf yang sedang diedit
  const [saved, setSaved] = useState<Config | null>(null); // versi aktif di database
  const [version, setVersion] = useState<number | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>(TABS[0]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg | null>(null);

  useEffect(() => { if (state.status === "out") router.replace("/admin/login"); }, [state.status, router]);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("config_versions").select("id,data").order("id", { ascending: false }).limit(1).single();
    if (error || !data) return setMsg({ t: "Gagal memuat konfigurasi: " + (error?.message ?? "kosong"), bad: true });
    setCfg(structuredClone(data.data as Config)); setSaved(data.data as Config); setVersion(data.id);
  }, []);
  useEffect(() => { if (state.status === "admin") load(); }, [state.status, load]);

  const dirty = useMemo(() => !!cfg && !!saved && JSON.stringify(cfg) !== JSON.stringify(saved), [cfg, saved]);
  const errors = useMemo(() => (cfg ? validateConfig(cfg) : []), [cfg]);
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const edit: Edit = (fn) => setCfg((prev) => { if (!prev) return prev; const c = structuredClone(prev); fn(c); return c; });

  async function save(data: Config, noteText: string) {
    setBusy(true); setMsg(null);
    try {
      const token = await getToken();
      const r = await fetch("/api/admin/config", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ data, note: noteText, baseVersion: version }) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 409) setMsg({ t: "Ada versi yang lebih baru dari admin lain. Muat ulang halaman ini, lalu ulangi perubahan Anda.", bad: true });
      else if (r.status === 422) setMsg({ t: "Perubahan tidak valid.", bad: true, list: j.errors });
      else if (!r.ok) setMsg({ t: "Gagal menyimpan: " + (j.detail ?? j.error ?? r.status), bad: true });
      else { await load(); setNote(""); setMsg({ t: `Tersimpan sebagai versi #${j.version}. Pengguna melihatnya setelah memuat ulang halaman aplikasi.` }); }
    } catch { setMsg({ t: "Gagal menyimpan: tidak ada koneksi.", bad: true }); }
    setBusy(false);
  }

  async function restore(id: number) {
    if (!confirm(`Pulihkan versi #${id}? Salinannya akan disimpan sebagai versi terbaru.` + (dirty ? " Perubahan di draf yang belum disimpan akan dibuang." : ""))) return;
    const { data, error } = await supabase.from("config_versions").select("data").eq("id", id).single();
    if (error || !data) return setMsg({ t: "Gagal memuat versi #" + id, bad: true });
    await save(data.data as Config, `Pulihkan versi #${id}`);
  }

  if (state.status === "loading" || state.status === "out") return <AppShell title="Admin · Data Master IKU" hero={false}><p className="p-6">Memuat...</p></AppShell>;
  if (state.status === "denied")
    return <AppShell title="Admin · Data Master IKU" hero={false}><main className="relative z-[1] p-6"><p>Akun {state.email} bukan admin.</p><button onClick={signOut} className="btn-out mt-3">Keluar</button></main></AppShell>;
  if (!cfg || !saved) return <AppShell title="Admin · Data Master IKU" hero={false}><main className="relative z-[1] p-6"><p>Memuat konfigurasi…</p>{msg && <p className="mt-2 text-bad">{msg.t}</p>}</main></AppShell>;

  return (
    <AppShell title="Admin · Data Master IKU" hero="admin" right={<>
      <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-1 rounded-full border border-white/25 bg-white/15 px-3 py-1.5 backdrop-blur"><ExternalLink size={14} /><span className="hidden sm:inline">Buka aplikasi</span></a>
      <span className="hidden max-w-[10rem] truncate md:inline">{state.email}</span>
      <button onClick={signOut} className="flex items-center gap-1 rounded-full border border-white/25 bg-white/15 px-3 py-1.5 backdrop-blur"><LogOut size={14} /><span className="hidden sm:inline">Keluar</span></button></>}>
      <main className="relative z-[1] mx-auto max-w-7xl space-y-4 px-3 pb-52 pt-4 md:px-6">
        <nav className="flex flex-wrap gap-2 rounded-2xl border border-line bg-card p-1.5 shadow-card">
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`rounded-xl px-4 py-2 text-sm font-bold transition active:scale-95 ${tab === t ? "bg-pri text-priink shadow" : "text-ink hover:bg-soft"}`}>{t}</button>
          ))}
        </nav>
        {tab === "Profil & IKU" && <ProfilTab cfg={cfg} edit={edit} />}
        {tab === "Satker" && <SatkerTab cfg={cfg} edit={edit} />}
        {tab === "Tembusan" && <TembusanTab cfg={cfg} edit={edit} />}
        {tab === "Riwayat" && <RiwayatTab saved={saved} version={version} busy={busy} onRestore={restore} />}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-card/95 px-3 pb-[calc(env(safe-area-inset-bottom)+10px)] pt-2.5">
        <div className="mx-auto max-w-7xl space-y-2">
          {msg && <div className={`text-sm font-medium ${msg.bad ? "text-bad" : "text-ok"}`}>{msg.t}{msg.list && <ul className="list-disc pl-5 font-normal">{msg.list.slice(0, 5).map((l, i) => <li key={i}>{l}</li>)}</ul>}</div>}
          {dirty && errors.length > 0 && (
            <div className="text-sm text-bad"><b>{errors.length} masalah</b> harus diperbaiki sebelum menyimpan:
              <ul className="list-disc pl-5">{errors.slice(0, 3).map((e, i) => <li key={i}>{e}</li>)}{errors.length > 3 && <li>…dan {errors.length - 3} lainnya</li>}</ul></div>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-mute">Versi aktif #{version}{dirty ? " · ada perubahan belum disimpan" : ""}</span>
            <input className="fld !w-auto min-w-[14rem] flex-1 !py-2 !text-sm" placeholder="Catatan perubahan (opsional)" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
            <button disabled={!dirty || busy} onClick={() => { if (confirm("Buang semua perubahan yang belum disimpan?")) { setCfg(structuredClone(saved)); setMsg(null); } }} className="rounded-lg border border-line px-3 py-2 text-sm disabled:opacity-40">Buang perubahan</button>
            <button disabled={!dirty || busy || errors.length > 0} onClick={() => save(cfg, note)} className="rounded-full bg-pri px-6 py-2.5 font-bold text-priink shadow-card disabled:opacity-40">{busy ? "Menyimpan…" : "Simpan versi baru"}</button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}