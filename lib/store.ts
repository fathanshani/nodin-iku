"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { get, set, del } from "idb-keyval";
import { EMPTY, Form, FilesMap } from "./data";

type S = Form & { patch: (p: Partial<Form>) => void; setVal: (k: "t" | "c", i: number, v: string) => void; reset: () => void };
export const useForm = create<S>()(persist((s) => ({
  ...EMPTY,
  patch: (p) => s(p),
  setVal: (k, i, v) => s((st) => ({ [k]: { ...st[k], [i]: v } }) as Partial<Form>),
  reset: () => s({ ...EMPTY }),
}), { name: "ikuDraft", skipHydration: true, storage: createJSONStorage(() => { if (typeof window === "undefined") throw new Error("ssr"); return window.localStorage; }), version: 2, migrate: (s: unknown) => { const o = s as Record<string, unknown>; return { ...o, satker: o.satker ?? o.upt ?? "" } as never; }, partialize: ({ tw, satker, no, tgl, kat, t, c }) => ({ tw, satker, no, tgl, kat, t, c }) }));

const KEY = "ikuFiles";
export const loadFiles = async (): Promise<FilesMap> => { try { return (await get(KEY)) ?? {}; } catch { return {}; } };
export const saveFiles = async (f: FilesMap) => { try { await set(KEY, f); } catch {} };
export const clearFiles = async () => { try { await del(KEY); } catch {} };
