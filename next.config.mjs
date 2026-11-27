/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // A página de feitiços passou a se chamar Arcanismo; links antigos continuam funcionando.
  async redirects() { return [
    { source: "/feiticos", destination: "/arcanismo", permanent: true },
    // O "Gerenciar sistema" saiu: tudo é editado nas próprias páginas.
    { source: "/painel/sistema/:path*", destination: "/painel", permanent: false },
    { source: "/campanha/:id/sistema", destination: "/campanha/:id", permanent: false },
  ]; },
};
export default nextConfig;
