import { publicClient } from "@/lib/supabase/public";
import { PageTitle, Empty } from "@/components/ui";
import { PageBlocks } from "@/components/PageBlocks";
import { HiddenRaces, RaceControls } from "@/components/edit/RaceControls";
import { StickyBar } from "@/components/StickyBar";
import { RaceDetail } from "@/components/RaceDetail";
import { pageTexts } from "@/lib/page-texts";
import type { ProgRow, ProgTable, Race, Variant } from "@/lib/types";

export const metadata = { title: "Raças" };
export const revalidate = 60;

/** Todas as raças, com tudo (descrição, variantes e tabelas), numa página só. */
export default async function Racas() {
  const sb = publicClient();
  const [{ data: races }, { data: vars }, { data: rows }, { data: tabs }, text] = await Promise.all([
    sb.from("races").select("*").order("name"), sb.from("race_variants").select("*").order("name"),
    sb.from("progression_rows").select("*").order("level"), sb.from("progression_tables").select("*"), pageTexts("racas"),
  ]);
  // Druída Puro é variante do Druída; o Forjado é descrito no contrato Forjar (em /arcanismo). Os registros continuam valendo nas fichas.
  const all = ((races ?? []) as Race[]).filter((r) => r.slug !== "druida_puro" && r.slug !== "forjado");
  const rs = all.filter((r) => !r.hidden);
  return (
    <>
      <PageTitle sub={text("subtitulo", "Cada raça segue a sua própria tabela oficial — nenhuma progressão é compartilhada por suposição.", "subtítulo de Raças")}>{text("titulo", "Raças e variantes", "título de Raças")}</PageTitle>
      {rs.length === 0 ? <Empty>Nenhuma raça cadastrada.</Empty> : (
        <>
          <StickyBar><nav aria-label="Raças" className="flex flex-wrap gap-2 text-sm">{rs.map((r) => <a key={r.slug} href={`#${r.slug}`} className="badge border-ink-600 no-underline hover:border-gold-400">{r.name}</a>)}</nav></StickyBar>
          {rs.map((r) => (
            <section key={r.slug} id={r.slug} className="mb-12 scroll-mt-4">
              <h2 className="mb-3 flex items-center gap-2 text-3xl">{r.name} <span className="text-base"><RaceControls slug={r.slug} name={r.name} /></span></h2>
              <RaceDetail r={r} vars={((vars ?? []) as Variant[]).filter((v) => v.race_slug === r.slug)} rows={(rows ?? []) as ProgRow[]} tabs={(tabs ?? []) as ProgTable[]} />
              <PageBlocks page={`raca:${r.slug}`} />
            </section>
          ))}
        </>
      )}
      <HiddenRaces races={all.filter((r) => r.hidden).map((r) => ({ slug: r.slug, name: r.name }))} />
      <PageBlocks page="racas" />
    </>
  );
}
