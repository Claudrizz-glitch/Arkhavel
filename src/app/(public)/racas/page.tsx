import Link from "next/link";
import { publicClient } from "@/lib/supabase/public";
import { PageTitle, Empty } from "@/components/ui";
import { PageBlocks } from "@/components/PageBlocks";
import { ExtraFields } from "@/components/edit/ExtraFields";
import { HiddenRaces, RaceControls } from "@/components/edit/RaceControls";
import { pageTexts } from "@/lib/page-texts";
import type { Race, Variant } from "@/lib/types";

export const metadata = { title: "Raças" };
export const revalidate = 60;

/** Cor das tags: corpo = vinho, magia = arcano, perfil = dourado. */
const TONE = { corpo: "border-wine-400", magia: "border-arcane-500", perfil: "border-gold-600/60" } as const;

export default async function Racas() {
  const sb = publicClient();
  const [{ data: races }, { data: vars }, text] = await Promise.all([sb.from("races").select("*").order("name"), sb.from("race_variants").select("*").order("name"), pageTexts("racas")]);
  // Druída Puro é variante do Druída; o Forjado é descrito no contrato Forjar (em /arcanismo). Os registros continuam valendo nas fichas.
  const all = ((races ?? []) as Race[]).filter((r) => r.slug !== "druida_puro" && r.slug !== "forjado"); const vs = (vars ?? []) as Variant[];
  const rs = all.filter((r) => !r.hidden);
  return (
    <>
      <PageTitle sub={text("subtitulo", "Cada raça segue a sua própria tabela oficial — nenhuma progressão é compartilhada por suposição.", "subtítulo de Raças")}>{text("titulo", "Raças e variantes", "título de Raças")}</PageTitle>
      {rs.length === 0 ? <Empty>Nenhuma raça cadastrada.</Empty> : (
        <div className="grid gap-4 sm:grid-cols-2">
          {rs.map((r) => {
            const names = vs.filter((v) => v.race_slug === r.slug).map((v) => v.name);
            return (
              // O link cobre o card inteiro; os botões do Mestre ficam por cima, fora do link.
              <div key={r.slug} className="card relative flex flex-col hover:border-gold-400">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-xl">{r.name}</h2>
                  <span className="relative z-10"><RaceControls slug={r.slug} name={r.name} /></span>
                </div>
                <p className="mt-1 text-sm text-parch-300">{r.description}</p>
                <ExtraFields fields={r.extra_fields} />
                <p className="mt-auto flex flex-wrap gap-2 pt-3 text-xs">
                  {(r.traits ?? []).map((t, i) => <span key={i} className={`badge ${TONE[t.tone] ?? TONE.perfil}`}>{t.label}</span>)}
                </p>
                <p className="mt-2 min-h-8 text-xs text-parch-500">{names.length ? `Variantes: ${names.join(", ")}` : "Sem variantes"}</p>
                <Link href={`/racas/${r.slug}`} className="absolute inset-0 rounded-lg" aria-label={r.name} />
              </div>
            );
          })}
        </div>
      )}
      <HiddenRaces races={all.filter((r) => r.hidden).map((r) => ({ slug: r.slug, name: r.name }))} />
      <PageBlocks page="racas" />
    </>
  );
}
