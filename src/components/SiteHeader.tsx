"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { SignOutButton } from "./client";

const LINKS = [
  { href: "/regras", label: "Regras" }, { href: "/racas", label: "Raças" }, { href: "/arcanismo", label: "Arcanismo" },
  { href: "/bencaos", label: "Bênçãos" }, { href: "/itens", label: "Itens" }, { href: "/bestiario", label: "Bestiário" },
];
// Lembra o estado entre trocas de página, para os botões não piscarem.
let known: boolean | null = null;
/** Última página de campanha visitada (guardada no navegador): permite voltar dela depois de consultar Itens, Arcanismo etc. */
export const LAST_CAMPAIGN_KEY = "arkhavel.ultima_pagina_campanha";

/** Montado no layout da campanha: grava a página atual. */
export function LastCampaignTracker() {
  const path = usePathname();
  useEffect(() => { try { if (path.startsWith("/campanha/")) localStorage.setItem(LAST_CAMPAIGN_KEY, path); } catch { /* armazenamento indisponível */ } }, [path]);
  return null;
}

export function SiteHeader() {
  const path = usePathname();
  const [logged, setLogged] = useState<boolean | null>(known);
  const [back, setBack] = useState<string | null>(null);
  // Fora da campanha e do painel, oferece voltar para onde o usuário estava (ex.: a ficha).
  useEffect(() => {
    const outside = !path.startsWith("/campanha/") && !path.startsWith("/painel");
    try { setBack(outside ? localStorage.getItem(LAST_CAMPAIGN_KEY) : null); } catch { setBack(null); }
  }, [path]);
  useEffect(() => {
    // Lê a sessão no navegador (sem ida ao servidor). A segurança real está no RLS e no middleware.
    const { data } = createClient().auth.onAuthStateChange((_event, session) => { known = !!session; setLogged(known); });
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <header id="site-header" className="sticky top-0 z-40 border-b border-gold-600/30 bg-ink-900/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="font-display text-2xl tracking-widest text-gold-300 no-underline">✦ ARKHAVEL</Link>
        <nav aria-label="Principal" className="flex flex-wrap items-center gap-1">
          {LINKS.map((l) => {
            const on = path === l.href || path.startsWith(`${l.href}/`);
            return <Link key={l.href} href={l.href} aria-current={on ? "page" : undefined}
              className={`rounded-md px-3 py-1.5 text-sm no-underline transition-colors ${on ? "bg-gold-600/30 text-gold-300" : "text-parch-300 hover:bg-ink-700"}`}>{l.label}</Link>;
          })}
        </nav>
        <div className="flex min-h-8 min-w-40 items-center justify-end gap-2">
          {logged === null ? null : logged ? (<>{back && <Link className="btn btn-sm btn-primary no-underline" href={back} title="Voltar para a página da campanha onde você estava">↩ {/\/fichas\/[^/]+$/.test(back) ? "Voltar à ficha" : "Voltar à campanha"}</Link>}<Link className="btn btn-sm no-underline" href="/painel">Meu painel</Link><SignOutButton /></>)
            : (<><Link className="btn btn-sm no-underline" href="/entrar">Entrar</Link><Link className="btn btn-sm btn-primary no-underline" href="/cadastrar">Criar conta</Link></>)}
        </div>
      </div>
    </header>
  );
}
export function SiteFooter() {
  return <footer className="mt-16 border-t border-ink-700 py-6 text-center text-xs text-parch-500">Sistema Arcano · Arkhavel — conteúdo extraído do documento oficial de regras.</footer>;
}
