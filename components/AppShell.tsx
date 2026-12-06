"use client";
import ThemeToggle from "./ThemeToggle";

type Props = { title: string; hero?: "user" | "admin" | false; right?: React.ReactNode; devBadge?: boolean; children: React.ReactNode };

/** Kerangka bersama halaman pengguna & admin: header bergambar, banner, latar gelombang, tombol tema. */
export default function AppShell({ title, hero = "user", right, devBadge, children }: Props) {
  return (
    <div className="app-bg">
      <header className="relative overflow-hidden bg-nav text-white">
        <div aria-hidden className="art absolute inset-0" style={{ backgroundImage: "var(--img-header)", backgroundPosition: "right center" }} />
        <div aria-hidden className="absolute inset-0 bg-nav/80 md:hidden" />
        <div className="relative mx-auto flex max-w-[1400px] items-center gap-3 px-3 pb-3 pt-[calc(env(safe-area-inset-top)+12px)] md:gap-4 md:px-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/theme/kkp.png" alt="/theme/logo.svg" className="h-11 w-11 shrink-0 md:h-14 md:w-14" />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-bold md:text-base">Kementerian Kelautan dan Perikanan</p>
            <p className="truncate text-[11px] opacity-85">Direktorat Jenderal Perikanan Tangkap</p>
          </div>
          <span aria-hidden className="mx-1 hidden h-10 w-px bg-white/35 lg:block" />
          <h1 className="hidden text-lg font-bold lg:block">{title}</h1>
          <div className="ml-auto flex items-center gap-2 text-sm md:gap-3">{right}<ThemeToggle /></div>
        </div>
        <h1 className="relative px-3 pb-3 text-base font-bold lg:hidden md:px-6">{title}</h1>
      </header>
      {devBadge && <p className="bg-acc px-4 py-1 text-center text-xs font-bold text-black">MODE DEV: Target &amp; lampiran tidak wajib diisi (testing)</p>}
      {/* {hero && (
        <section className={`relative mx-3 mt-4 overflow-hidden rounded-2xl shadow-card md:mx-6 ${hero === "user" ? "min-h-[120px] md:min-h-[170px]" : "min-h-[84px] md:min-h-[100px]"}`}>
          <div aria-hidden className="art absolute inset-0" style={{ backgroundImage: "var(--img-hero)", backgroundPosition: "right center" }} />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-[#051946]/90 via-[#051946]/45 to-transparent" />
          <div className="relative mx-auto flex min-h-[inherit] max-w-[1400px] items-center px-5 py-4 md:px-10">
            {hero === "user" ? (
              <p className="text-2xl font-extrabold leading-tight text-white drop-shadow md:text-4xl">Bersama Membangun<br />Kelautan dan Perikanan <span className="text-[#ffc21a]">Indonesia</span><br />yang <span className="text-[#ffc21a]">Berkelanjutan</span></p>
            ) : (
              <p className="text-xl font-extrabold leading-tight text-white drop-shadow md:text-3xl">Kelola <span className="text-[#ffc21a]">Data Master</span> IKU<br /><span className="text-sm font-medium opacity-90 md:text-base">Satker, indikator, dan tembusan</span></p>
            )}
          </div>
        </section>
      )} */}
      {children}
    </div>
  );
}
