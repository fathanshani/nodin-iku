import type { Config } from "tailwindcss";
const v = (n: string) => `var(--${n})`;
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { colors: { bg: v("bg"), card: v("card"), ink: v("ink"), mute: v("mute"), line: v("line"), pri: v("pri"), priink: v("priink"), acc: v("acc"), soft: v("soft"), bad: v("bad"), ok: v("ok") }, fontFamily: { serif: ["Georgia", "Times New Roman", "serif"] } } },
  plugins: [],
} satisfies Config;
