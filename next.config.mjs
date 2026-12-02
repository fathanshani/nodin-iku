// "standalone" hanya untuk build Docker; di Vercel tidak diperlukan.
const nextConfig = { reactStrictMode: true, ...(process.env.DOCKER_BUILD ? { output: "standalone" } : {}) };
export default nextConfig;
