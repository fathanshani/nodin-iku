import type { Config } from "tailwindcss";
const v = (n: string) => `rgb(var(--${n}) / <alpha-value>)`;
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { colors: { bg: v("bg"), card: v("card"), ink: v("ink"), mute: v("mute"), line: v("line"), pri: v("pri"), priink: v("priink"), acc: v("acc"), soft: v("soft"), nav: v("nav"), head: v("head"), headink: v("headink"), field: v("field"), bad: v("bad"), ok: v("ok") }, boxShadow: { card: "0 6px 22px -8px var(--shadow)" }, fontFamily: { serif: ["Georgia", "Times New Roman", "serif"] } } },
  plugins: [],
} satisfies Config;
