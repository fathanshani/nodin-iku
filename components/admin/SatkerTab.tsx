"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Config, SatkerCfg } from "@/lib/config";
import { Edit, nextSatkerId } from "@/lib/configEdit";

const cell = "fld !px-2 !py-1.5 !text-sm";

export default function SatkerTab({ cfg, edit }: { cfg: Config; edit: Edit }) {
  const [q, setQ] = useState("");
  const [nama, setNama] = useState("");
  const set = <K extends keyof SatkerCfg>(i: number, k: K, v: SatkerCfg[K]) => edit((c) => { c.satker[i][k] = v; });
  const rows = cfg.satker.map((s, i) => ({ s, i })).filter(({ s }) => (s.nama + s.namaLengkap).toLowerCase().includes(q.toLowerCase()));

  const add = () => {
    const n = nama.trim(); if (!n) return;
    edit((c) => {
      c.satker.push({ id: nextSatkerId(n, c.satker), nama: n, namaLengkap: n, kelompok: "UPT", jenis: "", kabKota: null, provinsi: null,
        profile: c.profiles[0]?.key ?? "", penerima: "Kepala " + n, tembusanTanpa: null, aktif: true });
    });
    setNama(""); setQ("");
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-card p-3">
        <div className="min-w-[14rem] flex-1"><label className="mb-1 block text-xs font-semibold text-mute">Cari satker</label>
          <input className="fld" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nama satker…" /></div>
        <div className="flex items-end gap-2">
          <div><label className="mb-1 block text-xs font-semibold text-mute">Satker baru</label>
            <input className="fld" value={nama} onChange={(e) => setNama(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder="Nama singkat" /></div>
          <button onClick={add} className="flex items-center gap-1.5 rounded-lg border-2 border-pri px-3 py-2 text-sm font-bold text-pri"><Plus size={16} /> Tambah</button>
        </div>
      </div>
      <p className="px-1 text-xs text-mute">Satker tidak dihapus; matikan <b>Aktif</b> untuk menyembunyikannya dari pilihan. Kelompok UPT menampilkan kab/kota dan provinsi; Direktorat/Sekretariat tidak.</p>
      <div className="overflow-x-auto rounded-xl border border-line bg-card">
        <table className="w-full min-w-[84rem] text-sm">
          <thead className="bg-soft text-left text-xs uppercase tracking-wide text-mute">
            <tr><th className="p-2">Nama</th><th className="p-2">Nama lengkap</th><th className="w-28 p-2">Kelompok</th><th className="w-24 p-2">Jenis</th>
              <th className="w-32 p-2">Kab/Kota</th><th className="w-36 p-2">Provinsi</th><th className="w-28 p-2">Profil IKU</th><th className="p-2">Penerima surat (Yth.)</th>
              <th className="w-56 p-2">Dikecualikan dari tembusan</th><th className="w-14 p-2">Aktif</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map(({ s, i }) => (
              <tr key={s.id} className={s.aktif ? "" : "opacity-50"}>
                <td className="p-2 align-top"><input className={cell} value={s.nama} onChange={(e) => set(i, "nama", e.target.value)} /><p className="mt-0.5 text-[11px] text-mute">id: {s.id}</p></td>
                <td className="p-2 align-top"><input className={cell} value={s.namaLengkap} onChange={(e) => set(i, "namaLengkap", e.target.value)} /></td>
                <td className="p-2 align-top"><select className={cell} value={s.kelompok} onChange={(e) => set(i, "kelompok", e.target.value as SatkerCfg["kelompok"])}>
                  <option value="UPT">UPT</option><option value="DIT">Direktorat</option><option value="SET">Sekretariat</option></select></td>
                <td className="p-2 align-top"><input className={cell} value={s.jenis} onChange={(e) => set(i, "jenis", e.target.value)} /></td>
                <td className="p-2 align-top"><input className={cell} value={s.kabKota ?? ""} onChange={(e) => set(i, "kabKota", e.target.value || null)} /></td>
                <td className="p-2 align-top"><input className={cell} value={s.provinsi ?? ""} onChange={(e) => set(i, "provinsi", e.target.value || null)} /></td>
                <td className="p-2 align-top"><select className={cell} value={s.profile} onChange={(e) => set(i, "profile", e.target.value)}>
                  {!cfg.profiles.some((p) => p.key === s.profile) && <option value={s.profile}>{s.profile} (tidak ada)</option>}
                  {cfg.profiles.map((p) => <option key={p.key}>{p.key}</option>)}</select></td>
                <td className="p-2 align-top"><input className={cell} value={s.penerima} onChange={(e) => set(i, "penerima", e.target.value)} /></td>
                <td className="p-2 align-top"><select className={cell} value={s.tembusanTanpa ?? ""} onChange={(e) => set(i, "tembusanTanpa", e.target.value || null)}>
                  <option value="">— tidak ada —</option>{cfg.tembusan.map((t) => <option key={t}>{t}</option>)}</select></td>
                <td className="p-2 text-center align-top"><input type="checkbox" checked={s.aktif} onChange={(e) => set(i, "aktif", e.target.checked)} /></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={10} className="p-4 text-center text-mute">Tidak ada satker yang cocok.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}