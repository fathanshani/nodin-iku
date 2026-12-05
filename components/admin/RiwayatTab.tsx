"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getToken } from "@/lib/useAdmin";
import { Config } from "@/lib/config";
import { diffConfig } from "@/lib/configEdit";

type V = { id: number; note: string | null; created_by: string | null; created_at: string };

export default function RiwayatTab({ saved, version, busy, onRestore }: { saved: Config; version: number | null; busy: boolean; onRestore: (id: number) => void }) {
  const [list, setList] = useState<V[] | null>(null);
  const [err, setErr] = useState("");
  const [diff, setDiff] = useState<{ id: number; lines: string[] } | null>(null);

  useEffect(() => {
    (async () => {
      const token = await getToken();
      const r = await fetch("/api/admin/config", { headers: { Authorization: `Bearer ${token}` } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) return setErr(j.error ?? "Gagal memuat riwayat");
      setList(j.versions ?? []);
    })();
  }, [version]);

  async function showDiff(id: number) {
    if (diff?.id === id) return setDiff(null);
    const { data, error } = await supabase.from("config_versions").select("data").eq("id", id).single();
    if (error || !data) return setErr("Gagal memuat versi #" + id);
    setDiff({ id, lines: diffConfig(saved, data.data as Config) });
  }

  if (err) return <p className="text-bad">{err}</p>;
  if (!list) return <p className="text-mute">Memuat riwayat…</p>;
  return (
    <div className="space-y-2">
      <p className="px-1 text-xs text-mute">Menyimpan selalu membuat versi baru; versi lama tidak dihapus. “Pulihkan” menyimpan salinan versi lama sebagai versi terbaru.</p>
      {list.map((v) => (
        <div key={v.id} className="rounded-xl border border-line bg-card p-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-bold text-pri">#{v.id}</span>
            {v.id === version && <span className="rounded-full bg-ok px-2 py-0.5 text-xs font-bold text-priink">aktif</span>}
            <span className="text-sm">{new Date(v.created_at).toLocaleString("id-ID")}</span>
            <span className="text-sm text-mute">oleh {v.created_by ? v.created_by.slice(0, 8) : "sistem"}</span>
            <span className="min-w-0 flex-1 truncate text-sm">{v.note ?? "–"}</span>
            {v.id !== version && <>
              <button onClick={() => showDiff(v.id)} className="rounded-lg border border-line px-3 py-1.5 text-sm">{diff?.id === v.id ? "Tutup" : "Lihat selisih"}</button>
              <button disabled={busy} onClick={() => onRestore(v.id)} className="rounded-lg border-2 border-pri px-3 py-1.5 text-sm font-bold text-pri disabled:opacity-50">Pulihkan</button>
            </>}
          </div>
          {diff?.id === v.id && (
            <div className="mt-2 rounded-lg bg-soft p-3 text-sm">
              <p className="mb-1 font-semibold">Jika dipulihkan, perubahan dari versi aktif (#{version}):</p>
              {diff.lines.length ? <ul className="list-disc space-y-0.5 pl-5">{diff.lines.slice(0, 200).map((l, i) => <li key={i}>{l}</li>)}</ul> : <p className="text-mute">Tidak ada perbedaan isi.</p>}
              {diff.lines.length > 200 && <p className="mt-1 text-mute">…dan {diff.lines.length - 200} perubahan lain.</p>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}