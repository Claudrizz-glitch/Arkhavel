import Link from "next/link";
import { publicClient } from "@/lib/supabase/public";
import { PageTitle, Empty } from "@/components/ui";
import type { Race, Variant } from "@/lib/types";

export const metadata = { title: "Raças" };
export const revalidate = 60;

/** Traços que resumem cada raça (definidos pelo Mestre e conferidos com as tabelas de progressão).
 *  corpo = vinho, magia = arcano, perfil = dourado. */
const TONE = { corpo: "border-wine-400", magia: "border-arcane-500", perfil: "border-gold-600/60" } as const;
const TRAITS: Record<string, [string, keyof typeof TONE][]> = {
  humano: [["Versátil", "perfil"], ["Mediano", "perfil"]],
  anao: [["Muita Vida", "corpo"], ["Golpes pesados", "corpo"], ["Sem Mana", "magia"]],
  druida: [["Corpo aprimorado", "corpo"], ["Feitiços próprios", "magia"]],
  profano: [["Frágil", "corpo"], ["Mago excepcional", "magia"], ["+5 em Feitos Mágicos", "magia"], ["Ignora ataques físicos comuns", "perfil"]],
};

export default async function Racas() {
  const sb = publicClient();
  const [{ data: races }, { data: vars }] = await Promise.all([sb.from("races").select("*").order("name"), sb.from("race_variants").select("*").order("name")]);
  // Druída Puro é variante do Druída; o Forjado é descrito no contrato Forjar (em /arcanismo). Os registros continuam valendo nas fichas.
  const rs = ((races ?? []) as Race[]).filter((r) => r.slug !== "druida_puro" && r.slug !== "forjado"); const vs = (vars ?? []) as Variant[];
  return (
    <>
      <PageTitle sub="Cada raça segue a sua própria tabela oficial — nenhuma progressão é compartilhada por suposição.">Raças e variantes</PageTitle>
      {rs.length === 0 ? <Empty>Nenhuma raça cadastrada.</Empty> : (
        <div className="grid gap-4 sm:grid-cols-2">
          {rs.map((r) => (
            <Link key={r.slug} href={`/racas/${r.slug}`} className="card flex flex-col no-underline hover:border-gold-400">
              <h2 className="text-xl">{r.name}</h2>
              <p className="mt-1 text-sm text-parch-300">{r.description}</p>
              <p className="mt-auto flex flex-wrap gap-2 pt-3 text-xs">
                {(TRAITS[r.slug] ?? []).map(([label, tone]) => <span key={label} className={`badge ${TONE[tone]}`}>{label}</span>)}
              </p>
              <p className="mt-2 min-h-8 text-xs text-parch-500">{vs.some((v) => v.race_slug === r.slug) ? `Variantes: ${vs.filter((v) => v.race_slug === r.slug).map((v) => v.name).join(", ")}` : "Sem variantes"}</p>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
