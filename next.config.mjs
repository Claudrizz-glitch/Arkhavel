/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // A página de feitiços passou a se chamar Arcanismo; links antigos continuam funcionando.
  async redirects() { return [{ source: "/feiticos", destination: "/arcanismo", permanent: true }]; },
};
export default nextConfig;
