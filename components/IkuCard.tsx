"use client";
import { motion, AnimatePresence } from "framer-motion";
import { Paperclip, X } from "lucide-react";
import { Item, FilesMap, pn, pct, pctNum, RELAX } from "@/lib/data";
import { useForm } from "@/lib/store";

/** Kolom baris desktop; harus sama dengan header tabel di app/page.tsx. */
export const ROW = "lg:grid-cols-[2.5rem_minmax(0,1fr)_9rem_9rem_4.5rem_15rem_4.5rem]";

type Props = { i: number | null; item: Item; files: FilesMap; setFiles: (f: FilesMap) => void; showErr: boolean };

/** Enter = pindah ke kolom berikutnya (Target -> Capaian -> Target IKU berikutnya). */
function nextOnEnter(e: React.KeyboardEvent<HTMLInputElement>) {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const all = [...document.querySelectorAll<HTMLInputElement>("[data-nav]")];
  all[all.indexOf(e.currentTarget) + 1]?.focus();
}

/** Mobile: kartu dengan Target & Capaian berdampingan. Desktop (lg): satu baris horizontal. */
export default function IkuCard({ i, item, files, setFiles, showErr }: Props) {
  const f = useForm();
  const { id, name, sat, per, kode } = item; // i = nomor di nota (null bila OFF); kunci isian = id IKU
  const on = !f.off[id], dim = on ? "" : "opacity-40";
  const list = files[id] ?? [];
  const hasT = !!pn(f.t[id]), hasF = list.length > 0, p = pctNum(f, item);
  const add = (fl: FileList | null) => {
    if (!fl) return;
    const ok = [...fl].filter((x) => x.type === "application/pdf" || x.type.startsWith("image/")).map((x) => ({ name: x.name, type: x.type, blob: x }));
    setFiles({ ...files, [id]: [...list, ...ok] });
  };
  const bad = showErr && !RELAX && on && (!hasT || !hasF);
  const c2 = "col-start-2 lg:col-start-auto";
  return (
    <div id={`iku-${id}`} className={`relative grid grid-cols-[2.5rem_minmax(0,1fr)] items-start gap-x-3 gap-y-2 rounded-xl border bg-card p-3 shadow-card lg:shadow-none ${ROW} lg:items-center lg:rounded-none lg:border-0 lg:px-4 lg:py-2.5 ${bad ? "border-bad lg:bg-bad/5" : "border-line"}`}>
      <span className={`grid h-8 w-8 place-items-center rounded-full bg-soft text-sm font-bold text-pri ${dim}`}>{i ?? "–"}</span>
      <div className={`min-w-0 pr-14 lg:pr-0 ${dim}`}>
        <p className="text-[15px] font-semibold leading-snug">{name}</p>
        <p className="mt-0.5 text-xs text-mute">{[kode, sat, per].filter(Boolean).join("  |  ")}</p>
      </div>
      <div className={`${c2} grid grid-cols-2 gap-2 lg:contents ${dim}`}>
        <div><label className="lbl">Target ({sat})</label>
          <input data-nav disabled={!on} className={`fld-pill ${showErr && !RELAX && on && !hasT ? "err" : ""}`} inputMode="decimal" placeholder="Target" value={f.t[id] ?? ""} onKeyDown={nextOnEnter} onChange={(e) => f.setVal("t", id, e.target.value)} /></div>
        <div><label className="lbl">Capaian ({sat})</label>
          <input data-nav disabled={!on} className="fld-pill" inputMode="decimal" placeholder="Capaian" value={f.c[id] ?? ""} onKeyDown={nextOnEnter} onChange={(e) => f.setVal("c", id, e.target.value)} /></div>
      </div>
      <div className={`${c2} flex items-center gap-2 lg:block lg:text-center ${dim}`}>
        <span className="text-xs font-semibold text-mute lg:hidden">% Capaian</span>
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-soft lg:hidden"><motion.span className="block h-full rounded-full bg-acc" animate={{ width: `${Math.min(p ?? 0, 100)}%` }} /></span>
        <span className="w-14 text-right text-sm font-bold lg:w-auto lg:text-center">{pct(f, item)}</span>
      </div>
      <div className={`${c2} ${dim}`}>
        <label className={`flex items-center justify-center gap-2 rounded-lg border-2 border-dashed px-3 py-2 text-sm font-semibold transition ${on ? "cursor-pointer active:bg-soft" : "pointer-events-none"} ${hasF ? "border-ok text-ok" : "border-pri text-pri"} ${showErr && !RELAX && on && !hasF ? "!border-bad !text-bad" : ""}`}>
          <Paperclip size={18} /> Unggah Lampiran{hasF && <span className="rounded-full bg-ok px-2 text-xs text-white">{list.length}</span>}
          <input type="file" multiple disabled={!on} accept="application/pdf,image/*" hidden onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
        </label>
        <AnimatePresence>
          {list.map((x, j) => (
            <motion.div key={x.name + j} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-1.5 flex items-center justify-between gap-2 rounded-md bg-soft px-2.5 py-1.5 text-xs">
              <span className="min-w-0 break-all text-left">{x.name}</span>
              <button aria-label="Hapus" className="shrink-0 text-bad" onClick={() => setFiles({ ...files, [id]: list.filter((_, k) => k !== j) })}><X size={16} /></button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <div className="absolute right-3 top-3 flex flex-col items-center gap-0.5 lg:static lg:justify-self-center">
        <button type="button" role="switch" aria-checked={on} aria-label={on ? `Nonaktifkan IKU ${name}` : `Aktifkan IKU ${name}`} onClick={() => f.setOn(id, !on)}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? "bg-pri" : "bg-line"}`}>
          <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? "left-[1.375rem]" : "left-0.5"}`} />
        </button>
        <span className={`text-[11px] font-bold ${on ? "text-pri" : "text-mute"}`}>{on ? "ON" : "OFF"}</span>
      </div>
    </div>
  );
}
