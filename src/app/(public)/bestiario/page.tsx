import { publicClient } from "@/lib/supabase/public";
import { PageBlocks } from "@/components/PageBlocks";
import { ExtraFields } from "@/components/edit/ExtraFields";
import { AddBar, ItemControls } from "@/components/edit/ContentControls";
import { pageTexts } from "@/lib/page-texts";
import { PageTitle } from "@/components/ui";
import { FilterList, type FilterGroup } from "@/components/FilterList";
import { CustomTags } from "@/components/Tags";
import { TagManager } from "@/components/edit/TagManager";
import { tagLayout, type TagDef } from "@/lib/tags";
import type { Creature, Region } from "@/lib/types";

export const metadata = { title: "Bestiário" };
export const revalidate = 60;
const ROMAN = ["", "I", "II", "III", "IV", "V"];
const CAT: Record<string, string> = { profano: "Profanos", animal: "Animais", outra: "Outras" };
/** O texto original começa com o nome da criatura: mostramos o nome no título e removemos a repetição só na exibição. */
const strip = (name: string, text: string) => (text.startsWith(name) ? text.slice(name.length).replace(/^[\s\-–]+/, "") : text);

export default async function Bestiario() {
  const sb = publicClient();
  const [{ data: rs }, { data: cs }, { data: ls }, { data: defRows }] = await Promise.all([
    sb.from("regions").select("*").eq("status", "published").order("name"),
    sb.from("creatures").select("*").eq("status", "published").order("periculosidade", { nullsFirst: true }).order("name"),
    sb.from("creature_regions").select("creature_id,region_id"),
    sb.from("tag_defs").select("*").eq("scope", "bestiario"),
  ]);
  const text = await pageTexts("bestiario");
  const regions = (rs ?? []) as Region[]; const list = (cs ?? []) as Creature[];
  const BUILTINS: [string, string][] = [...Object.entries(CAT), ...[1, 2, 3, 4, 5].map((n) => [`per${n}`, `Periculosidade ${ROMAN[n]}`] as [string, string])];
  const layout = tagLayout((defRows ?? []) as TagDef[], BUILTINS);
  // periculosidade é subtag de Profanos; criatura sem periculosidade informada só aparece em Profanos
  const facetOf = (c: Creature) => [...layout.facet(c.category, c.tags), ...(c.category === "profano" && c.periculosidade ? [`per${c.periculosidade}`] : [])];
  // um animal pode viver em vários biomas
  const links = (ls ?? []) as { creature_id: string; region_id: string }[];
  const regionIds = (c: Creature) => [...new Set([c.region_id, ...links.filter((l) => l.creature_id === c.id).map((l) => l.region_id)].filter((x): x is string => !!x))];
  const reg = (c: Creature) => (regionIds(c).length ? regionIds(c) : ["sem"]);
  const used = (all: [string, string][], of: (c: Creature) => string | string[]) => all.filter(([v]) => list.some((c) => [of(c)].flat().includes(v)));
  const present = new Set(list.flatMap((c) => facetOf(c)));
  const groups: FilterGroup[] = [
    { key: "cat", label: "Mostrar", options: layout.visibleOptions(present) },
    { key: "reg", label: "Região / bioma", options: used([...regions.map((g) => [g.id, g.name] as [string, string]), ["sem", "Sem região"]], reg) },
  ].filter((g) => g.options.length > 0);
  const entries = list.map((cr) => ({
    id: cr.id, section: layout.sectionOf(cr.category, cr.tags), text: `${cr.name} ${cr.description} ${cr.peculiarity ?? ""}`, facets: { cat: facetOf(cr), reg: reg(cr) },
    node: (
      <details className="card">
        <summary className="flex cursor-pointer flex-wrap items-center gap-2"><span className="font-display text-lg text-gold-300">{cr.name}</span>
          <span className="badge border-ink-600">{layout.titleOf(cr.category)}</span><CustomTags tags={cr.tags} />{cr.periculosidade && <span className="badge border-wine-400">Periculosidade {ROMAN[cr.periculosidade]}</span>}
          {cr.category === "animal" && cr.base_hp && <span className="badge border-wine-400">Vida {cr.base_hp}</span>}
          {regionIds(cr).map((r) => <span key={r} className="badge border-emerald-600/50">{regions.find((g) => g.id === r)?.name}</span>)}</summary>
        <div className="mt-2 flex justify-end"><ItemControls kind="criaturas" id={cr.id} name={cr.name} /></div>
        <p className="mt-2 whitespace-pre-line text-sm text-parch-300">{strip(cr.name, cr.description)}</p>
        {cr.category === "animal" && cr.peculiarity && <p className="mt-2 text-sm"><b className="text-gold-300">Peculiaridade:</b> {cr.peculiarity}</p>}
        {cr.category === "animal" && cr.damage && <p className="mt-1 text-sm"><b className="text-gold-300">Dano:</b> {cr.damage}</p>}
        <ExtraFields fields={cr.extra_fields} />
        {[["Características", cr.traits], ["Habilidades", cr.abilities], ["Fraquezas", cr.weaknesses], ["Habitat", cr.habitat], ["Comportamento", cr.behavior], ["Observações", cr.notes]].filter(([, v]) => v).map(([k, v]) => <p key={k} className="mt-2 text-sm"><b className="text-gold-300">{k}:</b> {v}</p>)}
      </details>
    ),
  }));
  const intro = regions.length > 0 && (
    <section className="mb-8"><h2 className="mb-2 text-2xl">Regiões e biomas</h2>
      <div className="space-y-2">{regions.map((g) => (<details key={g.id} className="card"><summary className="cursor-pointer font-display text-lg text-gold-300">{g.name}</summary><div className="mt-2 flex justify-end"><ItemControls kind="regioes" id={g.id} name={g.name} /></div><p className="mt-2 whitespace-pre-line text-sm text-parch-300">{strip(g.name.split(" (")[0], g.description)}</p><ExtraFields fields={g.extra_fields} /></details>))}</div></section>
  );
  return (
    <>
      <PageTitle sub={text("subtitulo", "Profanos, com a periculosidade do contrato, e animais, com a Vida base.", "subtítulo de Bestiário")}>{text("titulo", "Bestiário", "título de Bestiário")}</PageTitle>
      <AddBar options={[{ kind: "criaturas", label: "Nova criatura" }, { kind: "regioes", label: "Nova região" }]} />
      <TagManager scope="bestiario" builtins={BUILTINS} />
      <FilterList entries={entries} groups={groups} intro={intro} countLabel="Bestiário" sections={layout.sections} placeholder="Pesquisar criatura…" empty="Nenhuma criatura encontrada." gridClass="space-y-2" />
      <PageBlocks page="bestiario" />
    </>
  );
}
