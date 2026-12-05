"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FileDown, FileText, Loader2, RotateCcw } from "lucide-react";
import IkuCard from "@/components/IkuCard";
import { useForm, loadFiles, saveFiles, clearFiles } from "@/lib/store";
import { useConfigMeta, loadConfig } from "@/lib/configStore";
import ThemeToggle from "@/components/ThemeToggle";
import { getSatker, FilesMap, satkerOf, itemsOf, defaultTargets, legacyItemIds, pn, RELAX } from "@/lib/data";

export default function Page() {
  const f = useForm();
  useConfigMeta((s) => s.rev); // render ulang saat konfigurasi (dari cache/server) berganti
  const [files, setFilesState] = useState<FilesMap>({});
  const [ready, setReady] = useState(false);
  const [showErr, setShowErr] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null);

  useEffect(() => {
    loadConfig();
    Promise.resolve(useForm.persist.rehydrate()).then(() => loadFiles(legacyItemIds(useForm.getState().satker))).then((x) => { setFilesState(x); setReady(true); });
  }, []);
  useEffect(() => { if (!msg) return; const id = setTimeout(() => setMsg(null), 5000); return () => clearTimeout(id); }, [msg]);
  const setFiles = (x: FilesMap) => { setFilesState(x); saveFiles(x); };

  const sk = satkerOf(f), items = itemsOf(f), N = items.length, D = items.filter((x) => x.dd).length;
  const nT = items.filter((x) => pn(f.t[x.id])).length;
  const nF = items.filter((x) => x.dd && (files[x.id] ?? []).length).length;
  const head = [!!f.tw, !!sk, !!f.no.trim(), !!f.tgl, !!f.kat.trim()];
  const done = Math.round(((nT + nF + head.filter(Boolean).length * 3.6) / (N + D + 18)) * 100);

  /** Ganti satker. Bila jenis IKU-nya berbeda (UPT / tiap direktorat), isian dikosongkan (dengan konfirmasi bila sudah ada data). */
  function pickSatker(v: string) {
    const next = v === "" ? null : getSatker().find((x) => x.id === v) ?? null;
    if (!next || !sk || sk.profile === next.profile) {
      f.patch(next && !sk ? { satker: v, t: defaultTargets(next.profile), c: {} } : { satker: v });
      return;
    }
    const def = defaultTargets(sk.profile);
    const dirty = Object.values(f.c).some(Boolean) || Object.values(files).some((x) => x.length) || Object.entries(f.t).some(([k, x]) => x !== (def[k] ?? ""));
    if (dirty && !confirm("Format IKU satker ini berbeda. Target, Capaian, dan lampiran yang sudah diisi akan dikosongkan. Lanjutkan?")) return;
    f.patch({ satker: v, t: defaultTargets(next.profile), c: {} }); setFiles({}); setShowErr(false);
  }

  async function go(kind: "pdf" | "docx") {
    setShowErr(true);
    const headErr = (RELAX ? head.slice(0, 2) : head).findIndex((x) => !x);
    if (headErr >= 0) { setMsg({ t: "Lengkapi informasi surat terlebih dulu.", bad: true }); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    // Word hanya memuat nota, jadi lampiran hanya diwajibkan untuk PDF.
    const miss = RELAX ? -1 : items.findIndex((x) => !pn(f.t[x.id]) || (kind === "pdf" && x.dd && !(files[x.id] ?? []).length));
    if (miss >= 0) { setMsg({ t: `IKU ${miss + 1} belum lengkap (Target${kind === "pdf" && items[miss].dd ? " dan lampiran" : ""} wajib).`, bad: true }); setTimeout(() => document.getElementById(`iku-${miss + 1}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 350); return; }
    const save = (data: Uint8Array, type: string, name: string) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
    try {
      if (kind === "docx") {
        setBusy("Mengisi template Word…");
        const { fillTemplate } = await import("@/lib/docx");
        save(await fillTemplate(f), "application/vnd.openxmlformats-officedocument.wordprocessingml.document", `Nota Dinas Capaian IKU Triwulan ${f.tw} - ${sk!.full}.docx`);
        setMsg({ t: "File Word (nota dinas) berhasil diunduh." });
      } else {
        setBusy("Menyusun nota dinas…");
        const [{ generatePdf }, { buildNota }] = await Promise.all([import("@/lib/pdf"), import("@/lib/nota")]);
        let nota: ArrayBuffer | null = null;
        // Opsional: konversi DOCX asli via LibreOffice (NEXT_PUBLIC_SERVER_CONVERT=true). Bila gagal, pakai nota buatan browser.
        if (process.env.NEXT_PUBLIC_SERVER_CONVERT === "true") {
          try { const { fillTemplate } = await import("@/lib/docx"); const r = await fetch("/api/convert", { method: "POST", body: await fillTemplate(f) }); if (r.ok) nota = await r.arrayBuffer(); } catch {}
        }
        nota = nota ?? buildNota(f);
        const { bytes, name } = await generatePdf(f, files, nota, (i) => setBusy(`Menggabungkan lampiran IKU ${i}/${N}…`));
        save(bytes, "application/pdf", name);
        setMsg({ t: "PDF berhasil dibuat dan diunduh." });
      }
    } catch (e) { console.error(e); setMsg({ t: kind === "pdf" ? "Gagal membuat PDF. Pastikan semua lampiran valid (PDF/gambar tidak rusak)." : "Gagal membuat file Word.", bad: true }); }
    setBusy(null);
  }
  async function reset() { if (!confirm("Kosongkan semua data dan lampiran tersimpan?")) return; f.reset(); setFilesState({}); await clearFiles(); setShowErr(false); }
  const err = (ok: boolean) => (showErr && !ok ? " err" : "");

  return (
    <div className="pb-32">
      <header className="border-b-4 border-acc bg-pri px-4 pb-5 pt-[calc(env(safe-area-inset-top)+20px)] text-priink">
        <div className="mx-auto flex max-w-6xl items-start justify-between gap-3">
          <div><h1 className="font-serif text-xl font-bold leading-tight">Generator Nota Dinas Capaian IKU Satker</h1>
            <p className="mt-1 text-sm opacity-85">Draf tersimpan di browser Anda.</p></div>
          <ThemeToggle />
        </div>
        {RELAX && <p className="mx-auto mt-3 max-w-6xl rounded-md bg-acc px-3 py-1.5 text-xs font-bold text-black">MODE DEV: Target &amp; lampiran tidak wajib diisi (testing)</p>}
      </header>
      <main className="mx-auto max-w-6xl space-y-4 px-3 py-4">
        <section className="rounded-xl border border-line bg-card p-4">
          <h2 className="mb-3 font-serif text-base font-bold">1 · Informasi Surat</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div><label className="lbl !not-sr-only">Triwulan</label>
              <div className="grid grid-cols-4 gap-2">{["I", "II", "III", "IV"].map((t) => (
                <button key={t} onClick={() => f.patch({ tw: t })} className={`rounded-lg border py-2.5 text-sm font-bold transition active:scale-95 ${f.tw === t ? "border-pri bg-pri text-priink" : "border-line text-ink"} ${!f.tw && showErr ? "border-bad" : ""}`}>{t}</button>))}</div></div>
            <div><label className="lbl !not-sr-only">Nama Satker</label>
              <select className={"fld" + err(!!sk)} value={f.satker} onChange={(e) => pickSatker(e.target.value)}>
                <option value="">— Pilih Satker —</option>
                <optgroup label="UPT">{getSatker().map((x) => x.group === "UPT" && <option key={x.id} value={x.id}>{x.n}</option>)}</optgroup>
                <optgroup label="Direktorat & Sekretariat">{getSatker().map((x) => x.group !== "UPT" && <option key={x.id} value={x.id}>{x.n}</option>)}</optgroup></select></div>
            <div><label className="lbl !not-sr-only">Nomor Surat</label><input className={"fld" + err(!!f.no.trim())} value={f.no} onChange={(e) => f.patch({ no: e.target.value })} placeholder="mis. 123/DJPT.5/PL.510/IV/2027" /></div>
            <div><label className="lbl !not-sr-only">Tanggal Surat</label><input type="date" className={"fld" + err(!!f.tgl)} value={f.tgl} onChange={(e) => f.patch({ tgl: e.target.value })} /></div>
            <div className="sm:col-span-2 lg:col-span-2"><label className="lbl !not-sr-only">Nama Ketua Tim Kerja Dukungan Manajemen</label><input className={"fld" + err(!!f.kat.trim())} value={f.kat} onChange={(e) => f.patch({ kat: e.target.value })} placeholder="Nama lengkap + gelar" /></div>
          </div>
          <AnimatePresence>{sk && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-3 text-sm text-mute">{sk.full} — {sk.group === "UPT" ? `${sk.k}, ${sk.p}` : `format IKU khusus: ${N} indikator`}{sk.j === "BBPI" && " · Catatan: BBPI memiliki daftar IKU berbeda dari template 18 IKU."}</motion.p>}</AnimatePresence>
        </section>
        <h2 className="px-1 pt-2 font-serif text-base font-bold">2 · Indikator Kinerja Utama</h2>
        <div className="hidden grid-cols-[2rem_minmax(0,1fr)_8rem_8rem_4.5rem_14rem] gap-x-3 rounded-t-xl border border-b-0 border-line bg-soft px-4 py-2 text-xs font-bold uppercase tracking-wide text-mute lg:grid">
          <span>No</span><span>Indikator Kinerja (IKU)</span><span className="text-right">Target</span><span className="text-right">Capaian</span><span className="text-right">%</span><span>Data dukung</span></div>
        <div className="space-y-3 lg:space-y-0 lg:divide-y lg:divide-line lg:rounded-b-xl lg:border lg:border-line lg:bg-card">
          {!sk && <p className="p-4 text-center text-sm text-mute">Pilih Satker untuk menampilkan daftar IKU.</p>}
          {ready && items.map((it, k) => <IkuCard key={sk!.profile + it.id} i={k + 1} item={it} files={files} setFiles={setFiles} showErr={showErr} />)}
        </div>
        <button onClick={reset} className="mx-auto flex items-center gap-1.5 py-2 text-sm text-mute"><RotateCcw size={14} /> Kosongkan form</button>
      </main>
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-card px-3 pb-[calc(env(safe-area-inset-bottom)+10px)] pt-2.5">
        <AnimatePresence>{(msg || busy) && <motion.p initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} className={`mb-2 text-center text-sm font-medium ${msg?.bad ? "text-bad" : "text-ok"}`}>{busy ?? msg?.t}</motion.p>}</AnimatePresence>
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <div className="min-w-0 flex-1"><div className="h-2 overflow-hidden rounded-full bg-soft"><motion.div className="h-full bg-ok" animate={{ width: `${Math.min(done, 100)}%` }} /></div>
            <p className="mt-1 text-xs text-mute">Target {nT}/{N}{D > 0 && ` · Lampiran wajib ${nF}/${D}`}</p></div>
          <button onClick={() => go("docx")} disabled={!!busy} className="flex items-center gap-2 rounded-xl border-2 border-pri px-3.5 py-2.5 font-bold text-pri transition active:scale-95 disabled:opacity-60"><FileText size={18} /> Word</button>
          <button onClick={() => go("pdf")} disabled={!!busy} className="flex items-center gap-2 rounded-xl bg-pri px-4 py-3 font-bold text-priink transition active:scale-95 disabled:opacity-60">
            {busy ? <Loader2 className="animate-spin" size={18} /> : <FileDown size={18} />} PDF</button>
        </div>
      </div>
    </div>
  );
}