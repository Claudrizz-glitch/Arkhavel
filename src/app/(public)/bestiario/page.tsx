import { publicClient } from "@/lib/supabase/public";
import { PageBlocks } from "@/components/PageBlocks";
import { ExtraFields } from "@/components/edit/ExtraFields";
import { AddBar, ItemControls } from "@/components/edit/ContentControls";
import { pageTexts } from "@/lib/page-texts";
import { PageTitle } from "@/components/ui";
import { FilterList, type FilterGroup } from "@/components/FilterList";
import type { Creature, Region } from "@/lib/types";

export const metadata = { title: "Bestiário" };
export const revalidate = 60;
const ROMAN = ["", "I", "II", "III", "IV", "V"];
const CAT: Record<string, string> = { fauna_flora: "Fauna e Flora", profano: "Profanos", outra: "Outras" };
/** O texto original começa com o nome da criatura: mostramos o nome no título e removemos a repetição só na exibição. */
const strip = (name: string, text: string) => (text.startsWith(name) ? text.slice(name.length).replace(/^[\s\-–]+/, "") : text);

export default async function Bestiario() {
  const sb = publicClient();
  const [{ data: rs }, { data: cs }] = await Promise.all([
    sb.from("regions").select("*").eq("status", "published").order("name"),
    sb.from("creatures").select("*").eq("status", "published").order("periculosidade", { nullsFirst: true }).order("name"),
  ]);
  const text = await pageTexts("bestiario");
  const regions = (rs ?? []) as Region[]; const list = (cs ?? []) as Creature[];
  const per = (c: Creature) => (c.periculosidade ? String(c.periculosidade) : "sem");
  const reg = (c: Creature) => c.region_id ?? "sem";
  const used = (all: [string, string][], of: (c: Creature) => string) => all.filter(([v]) => list.some((c) => of(c) === v));
  const groups: FilterGroup[] = [
    { key: "cat", label: "Categoria", options: used(Object.entries(CAT), (c) => c.category) },
    { key: "per", label: "Periculosidade", options: used([...[1, 2, 3, 4, 5].map((n) => [String(n), ROMAN[n]] as [string, string]), ["sem", "Não informada"]], per) },
    { key: "reg", label: "Região / bioma", options: used([...regions.map((g) => [g.id, g.name] as [string, string]), ["sem", "Sem região"]], reg) },
  ].filter((g) => g.options.length > 0);
  const entries = list.map((cr) => ({
    id: cr.id, text: `${cr.name} ${cr.description}`, facets: { cat: cr.category, per: per(cr), reg: reg(cr) },
    node: (
      <details className="card">
        <summary className="flex cursor-pointer flex-wrap items-center gap-2"><span className="font-display text-lg text-gold-300">{cr.name}</span>
          <span className="badge border-ink-600">{CAT[cr.category]}</span>{cr.periculosidade && <span className="badge border-wine-400">Periculosidade {ROMAN[cr.periculosidade]}</span>}
          {cr.region_id && <span className="badge border-emerald-600/50">{regions.find((g) => g.id === cr.region_id)?.name}</span>}</summary>
        <div className="mt-2 flex justify-end"><ItemControls kind="criaturas" id={cr.id} name={cr.name} /></div>
        <p className="mt-2 whitespace-pre-line text-sm text-parch-300">{strip(cr.name, cr.description)}</p>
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
      <PageTitle sub={text("subtitulo", "Texto fiel ao material original. Periculosidade só aparece quando a fonte a informa; nenhuma estatística de combate foi inventada.", "subtítulo de Bestiário")}>{text("titulo", "Bestiário", "título de Bestiário")}</PageTitle>
      <AddBar options={[{ kind: "criaturas", label: "Nova criatura" }, { kind: "regioes", label: "Nova região" }]} />
      <FilterList entries={entries} groups={groups} intro={intro} countLabel="Criaturas" placeholder="Pesquisar criatura…" empty="Nenhuma criatura encontrada." gridClass="space-y-2" />
      <PageBlocks page="bestiario" />
    </>
  );
}
