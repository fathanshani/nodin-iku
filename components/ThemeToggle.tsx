"use client";
import { useEffect, useState } from "react";
import { Sun, Moon, Monitor } from "lucide-react";

type T = "system" | "light" | "dark";
const NEXT: Record<T, T> = { system: "light", light: "dark", dark: "system" };
const LABEL: Record<T, string> = { system: "Otomatis", light: "Terang", dark: "Gelap" };

export default function ThemeToggle() {
  const [t, setT] = useState<T>("system");
  useEffect(() => { try { const s = localStorage.getItem("theme"); if (s === "light" || s === "dark") setT(s); } catch {} }, []);
  const apply = (n: T) => {
    setT(n);
    const el = document.documentElement;
    if (n === "system") { delete el.dataset.theme; try { localStorage.removeItem("theme"); } catch {} }
    else { el.dataset.theme = n; try { localStorage.setItem("theme", n); } catch {} }
  };
  const Icon = t === "light" ? Sun : t === "dark" ? Moon : Monitor;
  return (
    <button onClick={() => apply(NEXT[t])} aria-label={`Tema: ${LABEL[t]}`} className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm font-medium text-priink active:scale-95">
      <Icon size={16} /> {LABEL[t]}
    </button>
  );
}
