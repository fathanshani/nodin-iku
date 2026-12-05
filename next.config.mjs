// "standalone" hanya untuk build Docker; di Vercel tidak diperlukan.
const nextConfig = {
  reactStrictMode: true,
  ...(process.env.DOCKER_BUILD ? { output: "standalone" } : {}),
  // Teruskan dua nilai publik ke browser tanpa menduplikasi variabel di Vercel.
  env: {
    NEXT_PUBLIC_SUPABASE_URL: process.env.SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY,
  },
};
export default nextConfig;