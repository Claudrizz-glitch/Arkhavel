import { publicClient } from "@/lib/supabase/public";
import { Card, PageTitle } from "@/components/ui";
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

function SpellBody({ s }: { s: Spell }) {
  const contract = s.kind === "contrato";
  return (
    <>
      <p className="mb-2 flex flex-wrap gap-2 text-xs">
        {(!contract || s.mana_cost !== null) && <span className="badge border-arcane-500">Mana: {s.mana_cost ?? "não documentado"}</span>}
        {s.cd !== null && <span className="badge border-ink-600">CD {s.cd}</span>}
        {s.range_text && <span className="badge border-ink-600">Alcance {s.range_text}</span>}
        {s.harmonic !== null && <span className="badge border-ink-600">{s.harmonic ? "Harmônico" : "Não harmônico"}</span>}
        {s.name === "Ruptura" && <span className="badge border-emerald-600/60">Especial: Druídas podem usar</span>}
        {s.passive && <span className="badge border-gold-600/60">Regra passiva (não conjurada)</span>}
      </p>
      <p className="text-sm text-parch-300">{s.description}</p>
      {contract && s.restrictions && <p className="mt-2 text-xs text-parch-500">Requisitos/restrições: {s.restrictions}</p>}
    </>
  );
}

export default async function Arcanismo() {
  const sb = publicClient();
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
      id: s.id, name: s.name, section: t, facets: { tipo: t }, text: `${s.name} ${race?.name ?? ""}`,
      node: (
        <div id={race ? "forjar" : undefined} className="scroll-mt-4">
          <Card title={s.name}><SpellBody s={s} />{race && <ForgedSpec race={race} rows={(rows ?? []) as ProgRow[]} />}</Card>
        </div>
      ),
    };
  });
  const families: FilterEntry[] = Object.entries(FAMILIES).flatMap(([category, fam]) => {
    const forms = all.filter((s) => inFamily(s) && s.category === category).sort((a, b) => (a.mana_cost ?? 0) - (b.mana_cost ?? 0));
    if (!forms.length) return [];
    return [{
      id: category, section: "geral", facets: { tipo: "geral" }, text: `${fam.name} ${forms.map((s) => s.name).join(" ")}`,
      node: (
        <Card title={fam.name}>
          <p className="mb-3 text-sm text-parch-500">{fam.note}</p>
          <div className="space-y-3">{forms.map((s) => (
            <div key={s.id} className="rounded-md border border-ink-600 p-3"><h3 className="mb-1 text-base">{s.name}</h3><SpellBody s={s} /></div>
          ))}</div>
        </Card>
      ),
    }];
  });
  // Os feitiços com manifestações abrem a seção dos gerais; o restante segue em ordem alfabética.
  const entries = [...families, ...singles.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))];
  const used = TYPES.filter(([v]) => entries.some((e) => e.section === v));
  return (
    <>
      <PageTitle sub="Custos, CD e alcance aparecem só quando existem no documento oficial.">Arcanismo</PageTitle>
      <FilterList entries={entries} groups={[{ key: "tipo", label: "Mostrar", options: used }]}
        sections={used.map(([key, title]) => ({ key, title }))}
        placeholder="Pesquisar feitiço por nome…" empty="Nenhum feitiço encontrado." gridClass="grid items-start gap-4 md:grid-cols-2" />
    </>
  );
}
