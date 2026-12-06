"use client";
import { useState } from "react";
import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import { Config, IkuItem, PERIODE } from "@/lib/config";
import { Edit, move, nextItemId } from "@/lib/configEdit";

const cell = "fld !px-2 !py-1.5 !text-sm";

export default function ProfilTab({ cfg, edit }: { cfg: Config; edit: Edit }) {
  const [key, setKey] = useState(cfg.profiles[0]?.key ?? "");
  const [newKey, setNewKey] = useState("");
  const p = cfg.profiles.find((x) => x.key === key) ?? cfg.profiles[0];
  const pi = p ? cfg.profiles.indexOf(p) : -1;
  const satuan = [...new Set(cfg.profiles.flatMap((x) => x.items.map((i) => i.satuan)).filter(Boolean))];
  const usedBy = (k: string) => cfg.satker.filter((s) => s.profile === k).length;

  const set = <K extends keyof IkuItem>(ii: number, k: K, v: IkuItem[K]) => edit((c) => { c.profiles[pi].items[ii][k] = v; });
  const addProfile = () => {
    const k = newKey.trim();
    if (!k || cfg.profiles.some((x) => x.key.toLowerCase() === k.toLowerCase())) return;
    edit((c) => { c.profiles.push({ key: k, nama: k, hasPeriode: false, items: [] }); });
    setKey(k); setNewKey("");
  };

  let no = 0;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-card p-3">
        <div className="min-w-[12rem]">
          <label className="mb-1 block text-xs font-semibold text-mute">Profil IKU</label>
          <select className="fld" value={p?.key ?? ""} onChange={(e) => setKey(e.target.value)}>
            {cfg.profiles.map((x) => <option key={x.key} value={x.key}>{x.key} ({usedBy(x.key)} satker)</option>)}
          </select>
        </div>
        {p && <label className="flex items-center gap-2 pb-2 text-sm">
          <input type="checkbox" checked={p.hasPeriode} onChange={(e) => edit((c) => { c.profiles[pi].hasPeriode = e.target.checked; })} />
          Tampilkan kolom Periode di nota
        </label>}
        <div className="ml-auto flex items-end gap-2">
          <div><label className="mb-1 block text-xs font-semibold text-mute">Profil baru</label>
            <input className="fld" placeholder="mis. BBPI" value={newKey} onChange={(e) => setNewKey(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addProfile()} /></div>
          <button onClick={addProfile} className="rounded-lg border-2 border-pri px-3 py-2 text-sm font-bold text-pri">Tambah</button>
        </div>
      </div>

      {p && <>
        <p className="px-1 text-xs text-mute">
          IKU tidak dihapus agar isian pengguna tetap aman; matikan kolom <b>Aktif</b> untuk menyembunyikannya. Nomor di nota mengikuti urutan IKU aktif.
          {!p.hasPeriode && " Kolom Periode tidak tampil di nota untuk profil ini."}
        </p>
        <div className="overflow-x-auto rounded-xl border border-line bg-card">
          <table className="w-full min-w-[60rem] text-sm">
            <thead className="bg-soft text-left text-xs uppercase tracking-wide text-mute">
              <tr><th className="w-20 p-2">No</th><th className="w-28 p-2">Kode</th><th className="p-2">Nama IKU</th><th className="w-32 p-2">Satuan</th>
                <th className="w-36 p-2">Periode</th><th className="w-28 p-2">Target awal</th><th className="w-20 p-2">Lampiran wajib</th><th className="w-16 p-2">Aktif</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {p.items.map((it, ii) => {
                const n = it.aktif ? ++no : null;
                return (
                  <tr key={it.id} className={it.aktif ? "" : "opacity-50"}>
                    <td className="p-2 align-top">
                      <div className="flex items-center gap-1">
                        <span className="w-6 text-center font-bold text-pri">{n ?? "–"}</span>
                        <button aria-label="Naik" className="rounded p-1 hover:bg-soft disabled:opacity-30" disabled={ii === 0} onClick={() => edit((c) => move(c.profiles[pi].items, ii, -1))}><ArrowUp size={14} /></button>
                        <button aria-label="Turun" className="rounded p-1 hover:bg-soft disabled:opacity-30" disabled={ii === p.items.length - 1} onClick={() => edit((c) => move(c.profiles[pi].items, ii, 1))}><ArrowDown size={14} /></button>
                      </div>
                    </td>
                    <td className="p-2 align-top"><input className={cell} value={it.kode ?? ""} onChange={(e) => set(ii, "kode", e.target.value || null)} /></td>
                    <td className="p-2 align-top"><textarea rows={2} className={cell} value={it.nama} onChange={(e) => set(ii, "nama", e.target.value)} />
                      <p className={`mt-0.5 text-[11px] ${it.nama.length > 200 ? "text-bad" : "text-mute"}`}>{it.nama.length}/200 · id: {it.id}</p></td>
                    <td className="p-2 align-top"><input className={cell} list="satuan-list" value={it.satuan} onChange={(e) => set(ii, "satuan", e.target.value)} /></td>
                    <td className="p-2 align-top"><select className={cell} value={it.periode ?? ""} onChange={(e) => set(ii, "periode", (e.target.value || null) as IkuItem["periode"])}>
                      <option value="">— kosong —</option>{PERIODE.map((x) => <option key={x}>{x}</option>)}</select></td>
                    <td className="p-2 align-top"><input className={cell} inputMode="decimal" value={it.targetAwal ?? ""} onChange={(e) => set(ii, "targetAwal", e.target.value || null)} /></td>
                    <td className="p-2 text-center align-top"><input type="checkbox" checked={it.wajibLampiran} onChange={(e) => set(ii, "wajibLampiran", e.target.checked)} /></td>
                    <td className="p-2 text-center align-top"><input type="checkbox" checked={it.aktif} onChange={(e) => set(ii, "aktif", e.target.checked)} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <datalist id="satuan-list">{satuan.map((s) => <option key={s} value={s} />)}</datalist>
        </div>
        <button onClick={() => edit((c) => { const pr = c.profiles[pi]; pr.items.push({ id: nextItemId(pr), kode: null, nama: "", satuan: "", periode: null, targetAwal: null, wajibLampiran: false, aktif: true }); })}
          className="flex items-center gap-1.5 rounded-lg border-2 border-pri px-3 py-2 text-sm font-bold text-pri"><Plus size={16} /> Tambah IKU</button>
      </>}
    </div>
  );
}