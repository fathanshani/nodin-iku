"use client";
import { create } from "zustand";
import { Config, validateConfig } from "./config";
import { applyConfig } from "./data";

const CACHE = "ikuConfig";
type Source = "bawaan" | "cache" | "server";
type Meta = { rev: number; version: number | null; source: Source };

/** Hanya penanda agar komponen dirender ulang saat konfigurasi berganti. Datanya ada di lib/data.ts. */
export const useConfigMeta = create<Meta>(() => ({ rev: 0, version: null, source: "bawaan" }));

function use(cfg: Config, version: number | null, source: Source) {
  applyConfig(cfg);
  useConfigMeta.setState((s) => ({ rev: s.rev + 1, version, source }));
}

/**
 * Urutan: data bawaan (sudah aktif sejak awal) -> salinan terakhir di browser -> server.
 * Gagal di tahap mana pun tidak menghentikan aplikasi; yang terakhir berhasil yang dipakai.
 */
export async function loadConfig() {
  try {
    const raw = localStorage.getItem(CACHE);
    if (raw) { const j = JSON.parse(raw); if (!validateConfig(j.config).length) use(j.config, j.version ?? null, "cache"); }
  } catch {}
  try {
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 8000);
    const r = await fetch("/api/config", { signal: ctrl.signal });
    clearTimeout(timer);
    if (!r.ok) return;
    const j = await r.json();
    if (validateConfig(j.config).length) return;
    use(j.config, j.version ?? null, "server");
    try { localStorage.setItem(CACHE, JSON.stringify({ version: j.version, config: j.config })); } catch {}
  } catch {}
}