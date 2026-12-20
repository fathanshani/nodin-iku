"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { get, set, del } from "idb-keyval";
import { EMPTY, Form, FilesMap, StoredFile, legacySatkerId, legacyItemIds } from "./data";

type S = Form & { patch: (p: Partial<Form>) => void; setVal: (k: "t" | "c", id: string, v: string) => void; setOn: (id: string, on: boolean) => void; reset: () => void };

/** Draf versi < 3 memakai indeks satker dan nomor urut IKU. Ubah ke id yang stabil. */
function migrateDraft(s: unknown, version: number) {
  const o = s as Record<string, unknown>;
  if (version >= 3) return o;
  const idx = String(o.satker ?? o.upt ?? "");
  const satker = idx === "" ? "" : legacySatkerId(idx);
  const ids = satker ? legacyItemIds(satker) : [];
  const remap = (m: unknown) => Object.fromEntries(Object.entries((m ?? {}) as Record<string, string>).filter(([k]) => ids[+k - 1]).map(([k, v]) => [ids[+k - 1], v]));
  return { ...o, satker, t: remap(o.t), c: remap(o.c) };
}

export const useForm = create<S>()(persist((s) => ({
  ...EMPTY,
  patch: (p) => s(p),
  setVal: (k, id, v) => s((st) => ({ [k]: { ...st[k], [id]: v } }) as Partial<Form>),
  setOn: (id, on) => s((st) => { const off = { ...st.off }; if (on) delete off[id]; else off[id] = true; return { off }; }),
  reset: () => s({ ...EMPTY }),
}), { name: "ikuDraft", skipHydration: true, storage: createJSONStorage(() => { if (typeof window === "undefined") throw new Error("ssr"); return window.localStorage; }), version: 4, migrate: (s, v) => ({ off: {}, ...migrateDraft(s, v) }) as never, partialize: ({ tw, satker, no, tgl, kat, t, c, off }) => ({ tw, satker, no, tgl, kat, t, c, off }) }));

const KEY = "ikuFiles";
/** legacyIds: id IKU menurut urutan daftar bawaan, untuk memigrasi lampiran lama yang kuncinya nomor urut. */
export const loadFiles = async (legacyIds: string[] = []): Promise<FilesMap> => {
  try {
    const raw = ((await get(KEY)) ?? {}) as Record<string, StoredFile[]>;
    const keys = Object.keys(raw);
    if (keys.length && keys.every((k) => /^\d+$/.test(k))) {
      const out: FilesMap = {};
      keys.forEach((k) => { const id = legacyIds[+k - 1]; if (id) out[id] = raw[k]; });
      await set(KEY, out);
      return out;
    }
    return raw;
  } catch { return {}; }
};
export const saveFiles = async (f: FilesMap) => { try { await set(KEY, f); } catch {} };
export const clearFiles = async () => { try { await del(KEY); } catch {} };