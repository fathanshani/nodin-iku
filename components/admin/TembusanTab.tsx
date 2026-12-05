"use client";
import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Config } from "@/lib/config";
import { Edit, move, renameTembusan } from "@/lib/configEdit";

export default function TembusanTab({ cfg, edit }: { cfg: Config; edit: Edit }) {
  const [baru, setBaru] = useState("");
  const add = () => { const t = baru.trim(); if (!t) return; edit((c) => { c.tembusan.push(t); }); setBaru(""); };
  return (
    <div className="max-w-2xl space-y-3">
      <p className="px-1 text-xs text-mute">Daftar tembusan standar untuk semua nota, sesuai urutan di sini. Satker yang dikecualikan (mis. direktorat penerima surat) diatur di tab Satker.</p>
      <ol className="space-y-2">
        {cfg.tembusan.map((t, i) => (
          <li key={i} className="flex items-center gap-2 rounded-xl border border-line bg-card p-2">
            <span className="w-6 text-center font-bold text-pri">{i + 1}</span>
            <input className="fld !py-1.5 !text-sm" value={t} onChange={(e) => edit((c) => renameTembusan(c, i, e.target.value))} />
            <button aria-label="Naik" className="rounded p-1.5 hover:bg-soft disabled:opacity-30" disabled={i === 0} onClick={() => edit((c) => move(c.tembusan, i, -1))}><ArrowUp size={16} /></button>
            <button aria-label="Turun" className="rounded p-1.5 hover:bg-soft disabled:opacity-30" disabled={i === cfg.tembusan.length - 1} onClick={() => edit((c) => move(c.tembusan, i, 1))}><ArrowDown size={16} /></button>
            <button aria-label="Hapus" className="rounded p-1.5 text-bad hover:bg-soft" onClick={() => edit((c) => { c.tembusan.splice(i, 1); })}><Trash2 size={16} /></button>
          </li>
        ))}
      </ol>
      <div className="flex gap-2">
        <input className="fld" placeholder="Tembusan baru" value={baru} onChange={(e) => setBaru(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} />
        <button onClick={add} className="flex shrink-0 items-center gap-1.5 rounded-lg border-2 border-pri px-3 py-2 text-sm font-bold text-pri"><Plus size={16} /> Tambah</button>
      </div>
    </div>
  );
}