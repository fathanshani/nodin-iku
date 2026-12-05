"use client";
import { motion, AnimatePresence } from "framer-motion";
import { Paperclip, X, CheckCircle2 } from "lucide-react";
import { Item, FilesMap, pn, pct, pctNum, RELAX } from "@/lib/data";
import { useForm } from "@/lib/store";

type Props = { i: number; item: Item; files: FilesMap; setFiles: (f: FilesMap) => void; showErr: boolean };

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
  const { id, name, sat, per, kode, dd } = item; // i = nomor tampilan; kunci isian = id IKU
  const list = files[id] ?? [];
  const hasT = !!pn(f.t[id]), hasF = list.length > 0, p = pctNum(f, item);
  const add = (fl: FileList | null) => {
    if (!fl) return;
    const ok = [...fl].filter((x) => x.type === "application/pdf" || x.type.startsWith("image/")).map((x) => ({ name: x.name, type: x.type, blob: x }));
    setFiles({ ...files, [id]: [...list, ...ok] });
  };
  const bad = showErr && !RELAX && (!hasT || (dd && !hasF));
  const c2 = "col-start-2 lg:col-start-auto";
  return (
    <div id={`iku-${i}`} className={`grid grid-cols-[2rem_minmax(0,1fr)] items-start gap-x-3 gap-y-2 rounded-xl border bg-card p-3 lg:grid-cols-[2rem_minmax(0,1fr)_8rem_8rem_4.5rem_14rem] lg:items-center lg:rounded-none lg:border-0 lg:px-4 ${bad ? "border-bad lg:bg-bad/5" : "border-line"}`}>
      <span className="grid h-7 w-7 place-items-center rounded-full bg-soft text-sm font-bold text-pri">{i}</span>
      <div className="min-w-0">
        <p className="text-[15px] font-semibold leading-snug">{name}</p>
        <p className="mt-1 flex flex-wrap gap-1.5 text-xs text-mute">
          {kode && <span className="rounded-full bg-soft px-2 py-0.5 font-semibold text-pri">{kode}</span>}
          <span className="rounded-full bg-soft px-2 py-0.5">{sat}</span>{per && <span className="rounded-full bg-soft px-2 py-0.5">{per}</span>}
        </p>
      </div>
      <div className={`${c2} grid grid-cols-2 gap-2 lg:contents`}>
        <div><label className="lbl">Target ({sat})</label>
          <input data-nav className={`fld lg:text-right ${showErr && !RELAX && !hasT ? "err" : ""}`} inputMode="decimal" placeholder="Target" value={f.t[id] ?? ""} onKeyDown={nextOnEnter} onChange={(e) => f.setVal("t", id, e.target.value)} /></div>
        <div><label className="lbl">Capaian ({sat})</label>
          <input data-nav className="fld lg:text-right" inputMode="decimal" placeholder="Capaian" value={f.c[id] ?? ""} onKeyDown={nextOnEnter} onChange={(e) => f.setVal("c", id, e.target.value)} /></div>
      </div>
      <div className={`${c2} flex items-center gap-2 lg:block`}>
        <span className="text-xs font-semibold text-mute lg:hidden">% Capaian</span>
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-soft lg:hidden"><motion.span className="block h-full rounded-full bg-acc" animate={{ width: `${Math.min(p ?? 0, 100)}%` }} /></span>
        <span className="w-14 text-right text-sm font-bold lg:w-auto">{pct(f, item)}</span>
      </div>
      <div className={c2}>
        <label className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed py-2 text-sm font-semibold active:bg-soft ${hasF ? "border-ok text-ok" : "border-pri text-pri"} ${showErr && !RELAX && dd && !hasF ? "!border-bad !text-bad" : ""}`}>
          {hasF ? <CheckCircle2 size={16} /> : <Paperclip size={16} />} {hasF ? `${list.length} lampiran · tambah` : (dd ? "Unggah lampiran" : "Lampiran (opsional)")}
          <input type="file" multiple accept="application/pdf,image/*" hidden onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
        </label>
        <AnimatePresence>
          {list.map((x, j) => (
            <motion.div key={x.name + j} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-1.5 flex items-center justify-between gap-2 rounded-md bg-soft px-2.5 py-1.5 text-xs">
              <span className="min-w-0 break-all">{x.name}</span>
              <button aria-label="Hapus" className="shrink-0 text-bad" onClick={() => setFiles({ ...files, [id]: list.filter((_, k) => k !== j) })}><X size={16} /></button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}