"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FileDown, FileText, Loader2, RotateCcw, ClipboardList, ListChecks, Building2, Hash, CalendarDays, UserRound, Search, Info } from "lucide-react";
import IkuCard, { ROW } from "@/components/IkuCard";
import AppShell from "@/components/AppShell";
import { useForm, loadFiles, saveFiles, clearFiles } from "@/lib/store";
import { useConfigMeta, loadConfig } from "@/lib/configStore";
import { getSatker, FilesMap, satkerOf, itemsOf, onItemsOf, defaultTargets, legacyItemIds, pn, RELAX } from "@/lib/data";

export default function Page() {
  const f = useForm();
  useConfigMeta((s) => s.rev); // render ulang saat konfigurasi (dari cache/server) berganti
  const [files, setFilesState] = useState<FilesMap>({});
  const [ready, setReady] = useState(false);
  const [showErr, setShowErr] = useState(false);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null);

  useEffect(() => {
    loadConfig();
    Promise.resolve(useForm.persist.rehydrate()).then(() => loadFiles(legacyItemIds(useForm.getState().satker))).then((x) => { setFilesState(x); setReady(true); });
  }, []);
  useEffect(() => { if (!msg) return; const id = setTimeout(() => setMsg(null), 5000); return () => clearTimeout(id); }, [msg]);
  const setFiles = (x: FilesMap) => { setFilesState(x); saveFiles(x); };

  const sk = satkerOf(f), items = itemsOf(f), on = onItemsOf(f), N = items.length, M = on.length;
  const nT = on.filter((x) => pn(f.t[x.id])).length;
  const nF = on.filter((x) => (files[x.id] ?? []).length).length;
  const numOf = new Map(on.map((x, k) => [x.id, k + 1])); // nomor di nota (hanya IKU ON)
  const head = [!!f.tw, !!sk, !!f.no.trim(), !!f.tgl, !!f.kat.trim()];
  const q0 = q.trim().toLowerCase();
  const shown = items.map((it) => ({ it, i: numOf.get(it.id) ?? null })).filter(({ it }) => !q0 || it.name.toLowerCase().includes(q0) || (it.kode ?? "").toLowerCase().includes(q0));

  /** Ganti satker. Bila jenis IKU-nya berbeda (UPT / tiap direktorat), isian dikosongkan (dengan konfirmasi bila sudah ada data). */
  function pickSatker(v: string) {
    const next = v === "" ? null : getSatker().find((x) => x.id === v) ?? null;
    if (!next || !sk || sk.profile === next.profile) {
      f.patch(next && !sk ? { satker: v, t: defaultTargets(next.profile), c: {}, off: {} } : { satker: v });
      return;
    }
    const def = defaultTargets(sk.profile);
    const dirty = Object.values(f.c).some(Boolean) || Object.values(files).some((x) => x.length) || Object.entries(f.t).some(([k, x]) => x !== (def[k] ?? ""));
    if (dirty && !confirm("Format IKU satker ini berbeda. Target, Capaian, dan lampiran yang sudah diisi akan dikosongkan. Lanjutkan?")) return;
    f.patch({ satker: v, t: defaultTargets(next.profile), c: {}, off: {} }); setFiles({}); setShowErr(false);
  }

  async function go(kind: "pdf" | "docx") {
    setShowErr(true);
    const headErr = (RELAX ? head.slice(0, 2) : head).findIndex((x) => !x);
    if (headErr >= 0) { setMsg({ t: "Lengkapi informasi surat terlebih dulu.", bad: true }); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    if (M === 0) { setMsg({ t: "Aktifkan (ON) minimal satu IKU untuk dilaporkan.", bad: true }); return; }
    // IKU yang ON wajib Target & lampiran. Word hanya memuat nota, jadi lampiran hanya diwajibkan untuk PDF.
    const miss = RELAX ? -1 : on.findIndex((x) => !pn(f.t[x.id]) || (kind === "pdf" && !(files[x.id] ?? []).length));
    if (miss >= 0) { setQ(""); setMsg({ t: `IKU ${items.indexOf(on[miss]) + 1} belum lengkap (Target${kind === "pdf" ? " dan lampiran" : ""} wajib untuk IKU yang ON).`, bad: true }); setTimeout(() => document.getElementById(`iku-${on[miss].id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 350); return; }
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
        const { bytes, name } = await generatePdf(f, files, nota, (i) => setBusy(`Menggabungkan lampiran IKU ${i}/${M}…`));
        save(bytes, "application/pdf", name);
        setMsg({ t: "PDF berhasil dibuat dan diunduh." });
      }
    } catch (e) { console.error(e); setMsg({ t: kind === "pdf" ? "Gagal membuat PDF. Pastikan semua lampiran valid (PDF/gambar tidak rusak)." : "Gagal membuat file Word.", bad: true }); }
    setBusy(null);
  }
  async function reset() { if (!confirm("Kosongkan semua data dan lampiran tersimpan?")) return; f.reset(); setFilesState({}); await clearFiles(); setShowErr(false); }
  const err = (ok: boolean) => (showErr && !ok ? " err" : "");

  const Title = ({ icon: Icon, children }: { icon: typeof ClipboardList; children: React.ReactNode }) => (
    <h2 className="flex items-center gap-3 text-lg font-bold md:text-xl"><span className="grid h-9 w-9 place-items-center rounded-lg bg-pri text-priink"><Icon size={20} /></span>{children}</h2>
  );
  const Lead = ({ icon: Icon }: { icon: typeof Hash }) => <Icon size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-pri" />;

  return (
    <AppShell title="Generator Nota Dinas Capaian IKU Satker" devBadge={RELAX}>
      <main className="relative z-[1] mx-auto max-w-[1400px] space-y-5 px-3 pb-44 pt-4 md:px-6">
        <section className="rounded-2xl border border-line bg-card p-4 shadow-card md:p-5">
          <div className="mb-4"><Title icon={ClipboardList}>1. Informasi Surat</Title></div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-[17rem_minmax(0,1.2fr)_minmax(0,1.2fr)_14rem]">
            <div><label className="lbl-v">Triwulan</label>
              <div className={`grid grid-cols-4 gap-1.5 rounded-xl border bg-soft p-1 ${!f.tw && showErr ? "border-bad" : "border-line"}`}>{["I", "II", "III", "IV"].map((t) => (
                <button key={t} onClick={() => f.patch({ tw: t })} className={`rounded-lg py-2 text-sm font-bold transition active:scale-95 ${f.tw === t ? "bg-pri text-priink shadow" : "text-ink hover:bg-card"}`}>{t}</button>))}</div></div>
            <div><label className="lbl-v">Nama Satker</label>
              <div className="relative"><Lead icon={Building2} />
                <select className={"fld pl-10" + err(!!sk)} value={f.satker} onChange={(e) => pickSatker(e.target.value)}>
                  <option value="">Pilih Satker</option>
                  <optgroup label="UPT">{getSatker().map((x) => x.group === "UPT" && <option key={x.id} value={x.id}>{x.n}</option>)}</optgroup>
                  <optgroup label="Direktorat & Sekretariat">{getSatker().map((x) => x.group !== "UPT" && <option key={x.id} value={x.id}>{x.n}</option>)}</optgroup></select></div></div>
            <div><label className="lbl-v">Nomor Surat</label>
              <div className="relative"><Lead icon={Hash} /><input className={"fld pl-10" + err(!!f.no.trim())} value={f.no} onChange={(e) => f.patch({ no: e.target.value })} placeholder="mis. 123/DJPT.5/PL.510/IV/2027" /></div></div>
            <div><label className="lbl-v">Tanggal Surat</label>
              <div className="relative"><Lead icon={CalendarDays} /><input type="date" className={"fld pl-10" + err(!!f.tgl)} value={f.tgl} onChange={(e) => f.patch({ tgl: e.target.value })} /></div></div>
            <div className="md:col-span-2"><label className="lbl-v">Nama Ketua Tim Kerja Dukungan Manajemen</label>
              <div className="relative"><Lead icon={UserRound} /><input className={"fld pl-10" + err(!!f.kat.trim())} value={f.kat} onChange={(e) => f.patch({ kat: e.target.value })} placeholder="Nama lengkap + gelar" /></div></div>
          </div>
          <AnimatePresence>{sk && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-3 text-sm text-mute">{sk.full} — {sk.group === "UPT" ? `${sk.k}, ${sk.p}` : `format IKU khusus: ${N} indikator`}{sk.j === "BBPI" && " · Catatan: BBPI memiliki daftar IKU berbeda dari template 18 IKU."}</motion.p>}</AnimatePresence>
        </section>

        <section className="rounded-2xl border border-line bg-card p-3 shadow-card md:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <Title icon={ListChecks}>2. Indikator Kinerja Utama</Title>
            <div className="relative w-full sm:w-72"><Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-mute" />
              <input className="fld !rounded-full pl-10" placeholder="Cari indikator…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          </div>
          <div className={`hidden gap-x-3 rounded-t-xl bg-head px-4 py-3 text-sm font-bold text-headink lg:grid ${ROW}`}>
            <span className="text-center">NO</span><span>Indikator Kinerja Utama</span><span className="text-center">Target</span><span className="text-center">Capaian</span><span className="text-center">%</span><span className="text-center">Data Dukung</span><span className="text-center">Aktif</span></div>
          <div className="space-y-3 lg:space-y-0 lg:divide-y lg:divide-line lg:rounded-b-xl lg:border lg:border-t-0 lg:border-line">
            {!sk && <p className="p-5 text-center text-sm text-mute">Pilih Satker untuk menampilkan daftar IKU.</p>}
            {sk && shown.length === 0 && <p className="p-5 text-center text-sm text-mute">Tidak ada indikator yang cocok dengan “{q}”.</p>}
            {ready && shown.map(({ it, i }) => <IkuCard key={sk!.profile + it.id} i={i} item={it} files={files} setFiles={setFiles} showErr={showErr} />)}
          </div>
        </section>
        <button onClick={reset} className="mx-auto flex items-center gap-1.5 py-2 text-sm text-mute hover:text-ink"><RotateCcw size={14} /> Kosongkan form</button>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-10 bg-gradient-to-t from-bg via-bg/90 to-transparent px-3 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-8 md:px-6">
        <AnimatePresence>{(msg || busy) && <motion.p initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} className={`mx-auto mb-2 w-fit max-w-full rounded-full bg-card px-4 py-1.5 text-center text-sm font-medium shadow-card ${msg?.bad ? "text-bad" : "text-ok"}`}>{busy ?? msg?.t}</motion.p>}</AnimatePresence>
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 rounded-2xl border border-line bg-card/90 px-4 py-2 text-sm shadow-card backdrop-blur">
            <Info size={18} className="shrink-0 text-pri" />
            <span>Total <b>{N}</b> indikator kinerja utama</span>
            {sk && <span className="text-mute">· ON {M} · Target {nT}/{M} · Lampiran {nF}/{M}</span>}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => go("docx")} disabled={!!busy} className="btn-out px-6 py-3">Unduh Word <FileText size={18} /></button>
            <button onClick={() => go("pdf")} disabled={!!busy} className="btn-pri px-6 py-3">
              Unduh PDF {busy ? <Loader2 className="animate-spin" size={18} /> : <FileDown size={18} />}</button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
