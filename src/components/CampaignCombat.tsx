import { spellExempt } from "@/domain/slots";
import { campaignContext } from "@/lib/data";
import { EncounterAdmin, EncounterBoard, NewEncounterButton } from "@/components/CombatTime";
import type { CombatSpells } from "@/components/CombatQuick";
import { CombatAnimals, type AnimalOption, type CombatAnimal } from "@/components/CombatAnimals";
import type { Encounter, LogRow, Participant, Sheet, Spell } from "@/lib/types";

/** Combate na Visão geral: o card do encontro só aparece quando há um em andamento; histórico fica recolhido. */
export async function CampaignCombat({ campaignId }: { campaignId: string }) {
  const { sb, role, preview, user } = await campaignContext(campaignId);
  const gm = role === "mestre";
  const { data: es } = await sb.from("encounters").select("*").eq("campaign_id", campaignId).order("created_at", { ascending: false }).limit(10);
  const encounters = (es ?? []) as Encounter[];
  const active = encounters.filter((e) => e.status === "ativo"); const done = encounters.filter((e) => e.status === "encerrado");
  const { data: ps } = active.length ? await sb.from("encounter_participants").select("*").in("encounter_id", active.map((e) => e.id)) : { data: [] };
  let parts = (ps ?? []) as Participant[];
  if (preview) {
    const { data: own } = await sb.from("characters").select("id,owner_id").eq("campaign_id", campaignId);
    const mine = new Set(((own ?? []) as { id: string; owner_id: string | null }[]).filter((c) => c.owner_id === user.id || c.id === preview.sheetId).map((c) => c.id));
    parts = parts.filter((p) => p.revealed || mine.has(p.character_id));
  }
  // Só o Mestre lê as fichas dos participantes (o RLS impede jogadores de ver NPCs)
  const { data: sh } = gm ? await sb.from("v_characters").select("*").eq("campaign_id", campaignId).order("name") : { data: [] };
  const sheets = (sh ?? []) as Sheet[];
  const spellsBy: Record<string, CombatSpells> = {};
  const ids = gm ? parts.map((p) => p.character_id) : [];
  if (ids.length) {
    const [{ data: cs }, { data: ci }, { data: jb }] = await Promise.all([
      sb.from("character_spells").select("character_id,spell_id,slotted,note").in("character_id", ids),
      sb.from("character_items").select("character_id,item_id").in("character_id", ids),
      sb.from("character_blessings").select("character_id, blessings!inner(name)").in("character_id", ids).eq("blessings.name", "A Justiça"),
    ]);
    const justice = new Set(((jb ?? []) as { character_id: string }[]).map((x) => x.character_id));
    const links = ((cs ?? []) as { character_id: string; spell_id: string; slotted: boolean; note: string }[]);
    const items = (ci ?? []) as { character_id: string; item_id: string }[];
    const [{ data: sp }, { data: deck }] = await Promise.all([
      links.length ? sb.from("spells").select("*").or(["id", "parent_id"].map((c) => `${c}.in.(${links.map((l) => l.spell_id).join(",")})`).join(",")).order("name") : Promise.resolve({ data: [] }),
      items.length ? sb.from("items").select("id").in("id", items.map((i) => i.item_id)).eq("properties->>mechanic", "baralho_arcano") : Promise.resolve({ data: [] }),
    ]);
    const decks = new Set(((deck ?? []) as { id: string }[]).map((d) => d.id));
    const castable = ((sp ?? []) as Spell[]).filter((s) => !s.passive && s.kind !== "contrato" && (s.mana_cost !== null || s.cost_step));
    for (const id of ids) spellsBy[id] = {
      // Só o que está em slot (ou não ocupa slot); com A Justiça, todo o arsenal (por +50% de Mana fora do slot).
      spells: castable.filter((s) => links.some((l) => l.character_id === id && l.spell_id === (s.parent_id ?? s.id) && (justice.has(id) || l.slotted || spellExempt(s, l.note)))),
      deck: items.some((i) => i.character_id === id && decks.has(i.item_id)),
    };
  }
  const { data: lg } = gm ? await sb.from("action_log").select("*").eq("campaign_id", campaignId).in("action", ["avancar_turno", "avancar_tempo"]).order("created_at", { ascending: false }).limit(20) : { data: [] };
  const log = (lg ?? []) as LogRow[];
  const alive = sheets.filter((s) => s.status !== "morta");
  // animais do bestiário no combate (só o Mestre)
  const [{ data: an }, { data: op }] = gm && active.length ? await Promise.all([
    sb.from("encounter_animals").select("*").in("encounter_id", active.map((e) => e.id)).order("created_at").order("name"),
    sb.from("creatures").select("id,name,base_hp,peculiarity,damage").eq("category", "animal").neq("status", "archived").not("base_hp", "is", null).or(`campaign_id.is.null,campaign_id.eq.${campaignId}`).order("name"),
  ]) : [{ data: [] }, { data: [] }];
  const animals = (an ?? []) as CombatAnimal[]; const options = (op ?? []) as AnimalOption[];
  if (!gm && active.length === 0) return null;
  return (
    <section aria-label="Combate" className="space-y-3">
      {gm && active.length === 0 && <NewEncounterButton campaignId={campaignId} sheets={alive} />}
      {active.map((e) => (
        <div key={e.id} className="card">
          <h2 className="card-title flex flex-wrap items-center justify-between gap-2"><span>Combate — {e.name}</span>
            {gm && <span className="font-sans"><NewEncounterButton campaignId={campaignId} sheets={alive} label="+ Novo encontro" className="btn btn-sm" /></span>}</h2>
          <EncounterBoard encounter={e} gm={gm} sheets={alive} spellsBy={spellsBy} parts={parts.filter((p) => p.encounter_id === e.id).map((p) => ({ ...p, sheet: sheets.find((s) => s.id === p.character_id) }))} />
          {gm && <CombatAnimals encounterId={e.id} options={options} animals={animals.filter((a) => a.encounter_id === e.id)} />}
        </div>
      ))}
      {gm && (log.length > 0 || done.length > 0) && (
        <details className="rounded-md border border-ink-600 p-3 text-sm">
          <summary className="cursor-pointer text-gold-300">Histórico do tempo e combates encerrados</summary>
          {done.length > 0 && <ul className="mt-2 space-y-2 text-parch-300">{done.map((e) => <li key={e.id} className="flex flex-wrap items-center justify-between gap-2"><span>{e.name} — {e.round} rodada(s)</span><EncounterAdmin encounter={e} /></li>)}</ul>}
          {log.length > 0 && <ul className="mt-2 max-h-64 divide-y divide-ink-700 overflow-y-auto">{log.map((l) => { const r = l.result as { from_turn: number; to_turn: number; regen: { name: string; hp: number[]; mana: number[] }[] };
            return <li key={l.id} className="py-1"><b className="text-gold-300">+{r.to_turn - r.from_turn} turno(s)</b> <span className="text-xs text-parch-500">{new Date(l.created_at).toLocaleString("pt-BR")}</span>
              <p className="text-parch-300">{r.regen.length === 0 ? "Sem alterações de recursos." : r.regen.map((x) => `${x.name} (${x.hp[0] !== x.hp[1] ? `Vida ${x.hp[0]}→${x.hp[1]}` : ""}${x.mana[0] !== x.mana[1] ? ` Mana ${x.mana[0]}→${x.mana[1]}` : ""})`).join("; ")}</p></li>; })}</ul>}
        </details>)}
    </section>
  );
}
