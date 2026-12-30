import { Sigil } from "@/components/Sigil";
import { publicClient } from "@/lib/supabase/public";
import { PageBlocks } from "@/components/PageBlocks";
import { ExtraFields } from "@/components/edit/ExtraFields";
import { AddBar, ItemControls } from "@/components/edit/ContentControls";
import { pageTexts } from "@/lib/page-texts";
import { Card, PageTitle } from "@/components/ui";
import { SpellTags } from "@/components/Tags";
import { tagLayout, type TagDef } from "@/lib/tags";
import { TagManager } from "@/components/edit/TagManager";
import { FilterList, type FilterEntry, type FilterOption } from "@/components/FilterList";
import { ForgedSpec } from "@/components/ForgedSpec";
import type { ProgRow, Race, Spell } from "@/lib/types";

export const metadata = { title: "Arcanismo" };
export const revalidate = 60;

/** Feitiços com várias manifestações: no banco cada manifestação é um registro (é assim que vai para a ficha);
 *  na página elas aparecem dentro de um único feitiço geral. */
const FAMILIES: Record<string, { name: string; note: string }> = {
  "Aparatação": { name: "Aparatação", note: "Feitiço geral de teletransporte, em duas formas." },
  "Feitiço elemental": { name: "Feitiço Elemental", note: "Três manifestações do mesmo feitiço geral. Especial: Druídas comuns também podem usá-lo." },
};
const TYPES: [string, string][] = [["fundamental", "Manipulação de Mana"], ["geral", "Feitiços gerais"], ["druidico", "Feitiços druídicos"], ["contrato", "Contratos gerais"], ["outro", "Outros"]];
function typeOf(s: Spell) {
  if (s.kind === "contrato") return "contrato";
  if (s.druidic) return "druidico";
  if (s.category === "Manipulação de Mana") return "fundamental";
  if (s.category === "Feitiço geral") return "geral";
  return "outro";
}

/** Harmônico e não harmônico são subtags dos druídicos. */
const HARM = (s: Spell): string[] => (s.harmonic === null || !s.druidic ? [] : [s.harmonic ? "harmonico" : "nao"]);
function SpellBody({ s }: { s: Spell }) {
  return (
    <div className="flex items-start gap-3">
      <Sigil code={s.sigil} name={s.name} />
      <div className="min-w-0 flex-1">
      <p className="mb-2 flex flex-wrap gap-2 text-xs">
        <SpellTags s={s} />
        {s.name === "Ruptura" && <span className="badge border-emerald-600/60">Especial: Druídas podem usar</span>}
        {s.passive && <span className="badge border-gold-600/60">Regra passiva (não conjurada)</span>}
      </p>
      <p className="whitespace-pre-line text-sm text-parch-300">{s.description}</p>
      <ExtraFields fields={s.extra_fields} />
      {s.restrictions && <p className="mt-2 text-xs text-parch-500"><b className="text-gold-300">Requisitos:</b> {s.restrictions}</p>}
      {typeof s.ritual === "string" && s.ritual && <p className="mt-1 text-xs text-parch-500"><b className="text-gold-300">Ritual de aprendizado:</b> {s.ritual}</p>}
      </div>
    </div>
  );
}

export default async function Arcanismo() {
  const sb = publicClient();
  const text = await pageTexts("arcanismo");
  const [{ data }, { data: forged }, { data: rows }, { data: defRows }] = await Promise.all([
    sb.from("spells").select("*").is("campaign_id", null).eq("status", "published").order("name"),
    sb.from("races").select("*").eq("slug", "forjado").maybeSingle(),
    sb.from("progression_rows").select("*").eq("table_slug", "forjado").order("level"),
    sb.from("tag_defs").select("*").eq("scope", "feiticos"),
  ]);
  const all = (data ?? []) as Spell[];
  const layout = tagLayout((defRows ?? []) as TagDef[], TYPES);
  const inFamily = (s: Spell) => s.kind !== "contrato" && !!FAMILIES[s.category];

  const singles: (FilterEntry & { name: string })[] = all.filter((s) => !inFamily(s)).map((s) => {
    const t = typeOf(s); const race = s.kind === "contrato" && s.name === "Forjar" ? (forged as Race | null) : null;
    return {
      id: s.id, name: s.name, section: layout.sectionOf(t, s.tags), facets: { tipo: [...layout.facet(t, s.tags), ...HARM(s)] }, text: `${s.name} ${race?.name ?? ""}`,
      node: (
        <div id={race ? "forjar" : undefined} className="scroll-mt-4">
          <Card title={s.name} actions={<ItemControls kind="feiticos" id={s.id} name={s.name} />}><SpellBody s={s} />{race && <ForgedSpec race={race} rows={(rows ?? []) as ProgRow[]} />}</Card>
        </div>
      ),
    };
  });
  const families: FilterEntry[] = Object.entries(FAMILIES).flatMap(([category, fam]) => {
    const forms = all.filter((s) => inFamily(s) && s.category === category).sort((a, b) => (a.mana_cost ?? 0) - (b.mana_cost ?? 0));
    if (!forms.length) return [];
    return [{
      id: category, section: layout.sectionOf("geral", forms.flatMap((s) => s.tags ?? [])), facets: { tipo: layout.facet("geral", forms.flatMap((s) => s.tags ?? [])) }, text: `${fam.name} ${forms.map((s) => s.name).join(" ")}`,
      node: (
        <Card title={fam.name}>
          <p className="mb-3 text-sm text-parch-500">{text(category === "Aparatação" ? "nota_aparatacao" : "nota_elemental", fam.note, `nota de ${fam.name}`)}</p>
          <div className="space-y-3">{forms.map((s) => (
            <div key={s.id} className="rounded-md border border-ink-600 p-3"><div className="mb-1 flex items-start justify-between gap-2"><h3 className="text-base">{s.name}</h3><ItemControls kind="feiticos" id={s.id} name={s.name} /></div><SpellBody s={s} /></div>
          ))}</div>
        </Card>
      ),
    }];
  });
  // Os feitiços com manifestações abrem a seção dos gerais; o restante segue em ordem alfabética.
  const entries = [...families, ...singles.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))];
  const sections = layout.sections.filter((x) => entries.some((e) => e.section === x.key));
  const present = new Set(entries.flatMap((e) => [e.facets?.tipo ?? []].flat()));
  const hasDruid = all.some((s) => s.druidic && s.harmonic !== null);
  const typeKeys = new Set(TYPES.map(([k]) => k));
  const tipoOptions: FilterOption[] = [...layout.options.filter(([k]) => !typeKeys.has(k) || present.has(k)), ...(hasDruid ? ([["harmonico", "Harmônico", "druidico"], ["nao", "Não harmônico", "druidico"]] as FilterOption[]) : [])];
  return (
    <>
      <FilterList header={<>
      <PageTitle sub={text("subtitulo", "As tags trazem os valores fixos; o que varia está explicado no texto.", "subtítulo de Arcanismo")}>{text("titulo", "Arcanismo", "título de Arcanismo")}</PageTitle>
      <AddBar options={[
        { kind: "feiticos", label: "Manipulação de Mana", initial: { kind: "feitico", category: "Manipulação de Mana" } },
        { kind: "feiticos", label: "Feitiço geral", initial: { kind: "feitico", category: "Feitiço geral" } },
        { kind: "feiticos", label: "Aparatação", initial: { kind: "feitico", category: "Aparatação" } },
        { kind: "feiticos", label: "Elemental", initial: { kind: "feitico", category: "Feitiço elemental" } },
        { kind: "feiticos", label: "Druídico", initial: { kind: "feitico", category: "Feitiço druídico", druidic: true, harmonic: true } },
        { kind: "feiticos", label: "Contrato", initial: { kind: "contrato", category: "Contrato geral" } },
      ]} />
      <TagManager scope="feiticos" builtins={TYPES} />
      <PageBlocks page="arcanismo-regras" top />
      </>} entries={entries} groups={[{ key: "tipo", label: "Categoria", options: tipoOptions }]}
        sections={sections}
        placeholder="Pesquisar feitiço por nome…" empty="Nenhum feitiço encontrado." masonry={2} />
      <PageBlocks page="arcanismo" />
    </>
  );
}
