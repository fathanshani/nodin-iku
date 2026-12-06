import "./globals.css";
import type { Metadata, Viewport } from "next";
export const metadata: Metadata = { title: "Generator Nota Dinas Capaian IKU Satker", description: "Isi data IKU, unggah data dukung, unduh satu PDF." };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0a2a66" };
// Terapkan tema tersimpan sebelum render pertama agar tidak berkedip.
const themeScript = `try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
