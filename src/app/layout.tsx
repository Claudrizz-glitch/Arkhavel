import type { Metadata } from "next";
import { Cinzel, Inter } from "next/font/google";
import "./globals.css";

const display = Cinzel({ subsets: ["latin"], variable: "--font-display" });
const body = Inter({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: { default: "Arkhavel", template: "%s · Arkhavel" },
  description: "Plataforma do RPG de mesa Arkhavel: regras, fichas, campanhas e ferramentas do Mestre.",
  // Ícones servidos de public/ (e não de src/app): o carregador de ícones do Next 15
  // quebra o build quando o caminho da pasta do projeto tem apóstrofo (ex.: "MVP's").
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png" },
    ],
    apple: "/apple-icon.png",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
