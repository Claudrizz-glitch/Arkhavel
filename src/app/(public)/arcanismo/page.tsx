import { publicClient } from "@/lib/supabase/public";
import { PageBlocks } from "@/components/PageBlocks";
import { ExtraFields } from "@/components/edit/ExtraFields";
import { AddBar, ItemControls } from "@/components/edit/ContentControls";
import { pageTexts } from "@/lib/page-texts";
import { Card, PageTitle } from "@/components/ui";
import { SpellTags } from "@/components/Tags";
import { maxDamage } from "@/lib/tags";
import { FilterList, type FilterEntry } from "@/components/FilterList";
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

const HARM = (s: Spell) => (s.harmonic === null ? "na" : s.harmonic ? "harmonico" : "nao");
const HARM_OPTIONS: [string, string][] = [["harmonico", "Harmônico"], ["nao", "Não harmônico"], ["na", "Sem classificação"]];
const sortOf = (list: Spell[]) => ({
  mana: list.reduce<number | null>((m, s) => (s.mana_cost === null ? m : m === null ? s.mana_cost : Math.min(m, s.mana_cost)), null),
  dano: list.reduce<number | null>((m, s) => { const d = maxDamage(s.damage_text); return d === null ? m : m === null ? d : Math.max(m, d); }, null),
  cd: list.reduce<number | null>((m, s) => (s.cd === null ? m : m === null ? s.cd : Math.min(m, s.cd)), null),
  nome: list[0]?.name ?? "",
});
const tagFacet = (list: Spell[]) => { const t = list.flatMap((s) => (s.tags ?? []).map((x) => x.title)); return t.length ? t : [""]; };

function SpellBody({ s }: { s: Spell }) {
  return (
    <>
      <p className="mb-2 flex flex-wrap gap-2 text-xs">
        <SpellTags s={s} />
        {s.name === "Ruptura" && <span className="badge border-emerald-600/60">Especial: Druídas podem usar</span>}
        {s.passive && <span className="badge border-gold-600/60">Regra passiva (não conjurada)</span>}
      </p>
      <p className="text-sm text-parch-300">{s.description}</p>
      <ExtraFields fields={s.extra_fields} />
      {s.restrictions && <p className="mt-2 text-xs text-parch-500"><b className="text-gold-300">Requisitos:</b> {s.restrictions}</p>}
    </>
  );
}

export default async function Arcanismo() {
  const sb = publicClient();
  const text = await pageTexts("arcanismo");
  const [{ data }, { data: forged }, { data: rows }] = await Promise.all([
    sb.from("spells").select("*").is("campaign_id", null).eq("status", "published").order("name"),
    sb.from("races").select("*").eq("slug", "forjado").maybeSingle(),
    sb.from("progression_rows").select("*").eq("table_slug", "forjado").order("level"),
  ]);
  const all = (data ?? []) as Spell[];
  const inFamily = (s: Spell) => s.kind !== "contrato" && !!FAMILIES[s.category];

  const singles: (FilterEntry & { name: string })[] = all.filter((s) => !inFamily(s)).map((s) => {
    const t = typeOf(s); const race = s.kind === "contrato" && s.name === "Forjar" ? (forged as Race | null) : null;
    return {
      id: s.id, name: s.name, section: t, facets: { tipo: t, harmonia: HARM(s), tag: tagFacet([s]) }, sort: sortOf([s]), text: `${s.name} ${race?.name ?? ""}`,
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
      id: category, section: "geral", facets: { tipo: "geral", harmonia: Array.from(new Set(forms.map(HARM))), tag: tagFacet(forms) }, sort: sortOf(forms), text: `${fam.name} ${forms.map((s) => s.name).join(" ")}`,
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
  const used = TYPES.filter(([v]) => entries.some((e) => e.section === v));
  const tagTitles = Array.from(new Set(all.flatMap((s) => (s.tags ?? []).map((t) => t.title)))).sort((a, b) => a.localeCompare(b, "pt-BR"));
  const harmUsed = HARM_OPTIONS.filter(([v]) => all.some((s) => HARM(s) === v));
  return (
    <>
      <PageTitle sub={text("subtitulo", "As tags trazem os valores fixos; o que varia está explicado no texto.", "subtítulo de Arcanismo")}>{text("titulo", "Arcanismo", "título de Arcanismo")}</PageTitle>
      <AddBar options={[
        { kind: "feiticos", label: "Manipulação de Mana", initial: { kind: "feitico", category: "Manipulação de Mana" } },
        { kind: "feiticos", label: "Feitiço geral", initial: { kind: "feitico", category: "Feitiço geral" } },
        { kind: "feiticos", label: "Aparatação", initial: { kind: "feitico", category: "Aparatação" } },
        { kind: "feiticos", label: "Elemental", initial: { kind: "feitico", category: "Feitiço elemental" } },
        { kind: "feiticos", label: "Druídico", initial: { kind: "feitico", category: "Feitiço druídico", druidic: true, harmonic: true } },
        { kind: "feiticos", label: "Contrato", initial: { kind: "contrato", category: "Contrato geral" } },
      ]} />
      <PageBlocks page="arcanismo-regras" top />
      <FilterList entries={entries} groups={[{ key: "tipo", label: "Mostrar", options: used }, { key: "harmonia", label: "Harmonia", options: harmUsed },
          ...(tagTitles.length ? [{ key: "tag", label: "Tags", options: [...tagTitles.map((t) => [t, t] as [string, string]), ["", "(sem tag)"] as [string, string]] }] : [])]}
        sorts={[{ key: "mana", label: "Custo de Mana" }, { key: "dano", label: "Dano máximo (dados)" }, { key: "cd", label: "CD" }, { key: "nome", label: "Nome" }]}
        sections={used.map(([key, title]) => ({ key, title }))}
        placeholder="Pesquisar feitiço por nome…" empty="Nenhum feitiço encontrado." masonry={2} />
      <PageBlocks page="arcanismo" />
    </>
  );
}
