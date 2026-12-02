import { notFound } from "next/navigation";
import Link from "next/link";
import { campaignContext } from "@/lib/data";
import { Card, StatusBadge } from "@/components/ui";
import { EditableBar, EditableField, EditableLevel, EditableSanity } from "@/components/EditableStats";
import { RealtimeRefresh } from "@/components/client";
import { BlessingsSection, ContractsSection, ItemsSection, LevelPanel, LogSection, ModifiersSection, ResourcePanel, SpellsSection, StatusPanel, type OwnedBlessing, type OwnedItem, type OwnedSpell, type RaceCtx } from "@/components/GmPanels";
import { BleedingPanel, ForgedPanel } from "@/components/BodyPanels";
import { Masonry } from "@/components/Masonry";
import { groupTitles } from "@/lib/blessing-groups";
import { PreviewSheetButton } from "@/components/PlayerPreview";
import { visibleSheets } from "@/lib/preview";
import { SheetPortrait } from "@/components/SheetPortrait";
import { SheetTextCard } from "@/components/SheetTextCards";
import { SheetOwnership, type PlayerOption } from "@/components/SheetOwnership";
import type { Absorption, Bleeding, BleedGradeRow, Blessing, CharBlessing, CharContract, CharItem, CharModifier, CharSpell, Item, LogRow, Race, Sheet, Spell, Variant } from "@/lib/types";

const TABLES = ["characters", "character_spells", "character_blessings", "character_items", "character_contracts", "character_modifiers", "character_bleedings", "mana_absorptions", "action_log"];
export default async function FichaPage({ params }: { params: Promise<{ id: string; cid: string }> }) {
  const { id, cid } = await params;
  const { sb, campaign, role, user, preview, sessionStart } = await campaignContext(id);
  const gm = role === "mestre";
  // RLS: jogador só enxerga a própria ficha; NPC/ficha alheia => vazio => 404
  const { data: row } = await sb.from("v_characters").select("*").eq("id", cid).eq("campaign_id", id).maybeSingle();
  if (!row) notFound();
  const sheet = row as Sheet;
  if (!visibleSheets([sheet], preview).length) notFound();
  const mine = sheet.owner_id === user.id || preview?.sheetId === sheet.id;

  const effRaceSlug = sheet.progression_slug === "druida_puro" ? "druida_puro" : sheet.race_slug;
  const [{ data: cs }, { data: cb }, { data: ci }, { data: cc }, { data: cm }, { data: lg }, { data: rc }, { data: vr }, { data: bl0 }, { data: ab0 }, { data: gr }] = await Promise.all([
    sb.from("character_spells").select("*").eq("character_id", cid), sb.from("character_blessings").select("*").eq("character_id", cid),
    sb.from("character_items").select("*").eq("character_id", cid), sb.from("character_contracts").select("*").eq("character_id", cid).order("granted_at"),
    sb.from("character_modifiers").select("*").eq("character_id", cid).eq("active", true),
    sb.from("action_log").select("*").eq("character_id", cid).order("created_at", { ascending: false }).limit(40),
    sb.from("races").select("*").eq("slug", effRaceSlug).maybeSingle(),
    sheet.variant_slug ? sb.from("race_variants").select("*").eq("race_slug", sheet.race_slug).eq("slug", sheet.variant_slug).maybeSingle() : Promise.resolve({ data: null }),
    sb.from("character_bleedings").select("*").eq("character_id", cid).order("started_turn", { ascending: false }).limit(30),
    sb.from("mana_absorptions").select("*").eq("character_id", cid).order("created_at", { ascending: false }).limit(10),
    sb.from("bleeding_grades").select("*").order("grade"),
  ]);
  const race = (rc ?? null) as Race | null; const variant = (vr ?? null) as Variant | null;
  const ctx: RaceCtx = { name: race?.name ?? sheet.race_slug, canCast: race?.can_cast ?? true, featBonus: race?.feat_bonus ?? 0, immuneSupernatural: race?.immune_supernatural ?? false, physicalIgnored: race?.physical_attacks_ignored ?? false, manaIsLife: race?.mana_is_life ?? false };
  const shared = ctx.manaIsLife && sheet.hp_current === null;
  const bleedings = (bl0 ?? []) as Bleeding[]; const lethal = bleedings.some((b) => b.active && b.grade === 8);
  const priv = bleedings.some((b) => b.active && b.kind === "privacao");

  const spellIds = ((cs ?? []) as CharSpell[]).map((x) => x.spell_id);
  const blessIds = ((cb ?? []) as CharBlessing[]).map((x) => x.blessing_id);
  const itemIds = ((ci ?? []) as CharItem[]).map((x) => x.item_id);
  const [{ data: sp }, { data: bl }, { data: it }] = await Promise.all([
    spellIds.length ? sb.from("spells").select("*").in("id", spellIds) : Promise.resolve({ data: [] }),
    blessIds.length ? sb.from("blessings").select("*").in("id", blessIds) : Promise.resolve({ data: [] }),
    itemIds.length ? sb.from("items").select("*").in("id", itemIds) : Promise.resolve({ data: [] }),
  ]);
  const ownedSpells = ((sp ?? []) as Spell[]).map((s) => ({ ...s, granted_at: "" })) as OwnedSpell[];
  const ownedBless = ((bl ?? []) as Blessing[]).map((b) => ({ ...b, complete: ((cb ?? []) as CharBlessing[]).find((x) => x.blessing_id === b.id)?.complete ?? false })) as OwnedBlessing[];
  // O texto da Bênção Completa só é buscado para as que ESTA ficha tem como Completa; o RLS ainda barra quem não pode ler.
  const completeIds = ownedBless.filter((b) => b.complete).map((b) => b.id);
  if (completeIds.length) {
    const { data: ct } = await sb.from("blessing_complete").select("blessing_id,description").in("blessing_id", completeIds);
    for (const b of ownedBless) b.completeText = ((ct ?? []) as { blessing_id: string; description: string }[]).find((x) => x.blessing_id === b.id)?.description;
  }
  const { data: gn } = await sb.from("page_texts").select("key,value").like("key", "bencaos.grupo_%");
  const ownedItems = ((ci ?? []) as CharItem[]).map((c) => ({ ...c, item: ((it ?? []) as Item[]).find((i) => i.id === c.item_id)! })).filter((x) => x.item) as OwnedItem[];

  let spellCat: Spell[] = [], blessCat: Blessing[] = [], itemCat: Item[] = [], others: { id: string; name: string; mana: number | null }[] = [], targets: { id: string; name: string; level: number }[] = [];
  if (gm) {
    const [a, b, c, o] = await Promise.all([
      sb.from("spells").select("*").eq("status", "published").order("name"), sb.from("blessings").select("*").eq("status", "published").order("grp").order("name"),
      sb.from("items").select("*").eq("status", "published").order("name"), sb.from("v_characters").select("id,name,mana_current,status,level").eq("campaign_id", id).neq("id", cid),
    ]);
    spellCat = (a.data ?? []) as Spell[]; blessCat = (b.data ?? []) as Blessing[]; itemCat = (c.data ?? []) as Item[];
    const all = (o.data ?? []) as { id: string; name: string; mana_current: number | null; status: string; level: number }[];
    others = all.filter((x) => x.status !== "morta" && x.mana_current !== null).map((x) => ({ id: x.id, name: x.name, mana: x.mana_current }));
    targets = all.map((x) => ({ id: x.id, name: x.name, level: x.level }));
  }
  const rights = Math.min(campaign.blessing_levels.filter((l) => l <= sheet.level).length, campaign.max_common_blessings);
  const xpNeeded = sheet.level === 0 ? null : 50 * sheet.level;
  const canEditText = !gm && mine && sheet.status !== "morta";
  const { data: owner } = sheet.owner_id ? await sb.from("profiles").select("display_name").eq("id", sheet.owner_id).maybeSingle() : { data: null };
  let players: PlayerOption[] = [];
  if (gm) {
    const { data: mem } = await sb.from("campaign_members").select("user_id").eq("campaign_id", id).eq("role", "jogador");
    const ids = ((mem ?? []) as { user_id: string }[]).map((m) => m.user_id);
    if (ids.length) {
      const [{ data: pf }, { data: owned }] = await Promise.all([
        sb.from("profiles").select("id,display_name").in("id", ids),
        sb.from("characters").select("owner_id").eq("campaign_id", id).in("owner_id", ids),
      ]);
      players = ((pf ?? []) as { id: string; display_name: string }[]).map((p) => ({ id: p.id, name: p.display_name, sheets: ((owned ?? []) as { owner_id: string }[]).filter((o) => o.owner_id === p.id).length }));
    }
  }
  const hasBar = sheet.hp_current !== null || shared;
  const barMax = shared ? sheet.max_mana : sheet.max_hp;

  return (
    <div className="space-y-4">
      <p className="flex items-center justify-between text-sm"><Link href={`/campanha/${id}/fichas`}>← Fichas</Link><span className="flex items-center gap-2">{gm && <PreviewSheetButton campaignId={id} sheetId={sheet.id} />}<RealtimeRefresh tables={TABLES} filter={`id=eq.${cid}`} /></span></p>
      {lethal && <p role="alert" className="rounded-md border border-wine-400 bg-wine-700/40 p-3 font-semibold text-red-200">☠ MORTE IMINENTE: há um sangramento de grau 8 ativo nesta ficha. A decisão sobre o desfecho é do Mestre.</p>}
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl"><EditableField sheet={sheet} field="name" gm={gm} /></h1>
            {(gm || sheet.title_line) && <p className="text-parch-300"><EditableField sheet={sheet} field="title_line" gm={gm} empty="Adicionar epíteto" /></p>}
            <p className="mt-1 text-sm text-parch-500">{ctx.name}{sheet.progression_slug === "druida_puro" && sheet.race_slug !== "druida_puro" ? ` (origem: ${sheet.race_slug})` : ""}{variant ? ` · ${variant.name}` : sheet.variant_slug ? ` · ${sheet.variant_slug}` : ""} · {sheet.kind === "mestre" ? (sheet.player_template ? "Ficha de jogador reservada (com o Mestre)" : "NPC privado do Mestre") : `Jogador: ${owner?.display_name ?? "—"}`}</p>
          </div>
          <div className="text-right"><StatusBadge status={sheet.status} />
            {sheet.status === "pendente" && !gm && <p className="mt-1 max-w-[16rem] text-xs text-amber-300">O Mestre precisa revisar e ativar esta ficha antes do uso.</p>}
            {sheet.status === "morta" && <p className="mt-1 text-xs text-red-300">✝ Personagem morto — ficha preservada.</p>}</div>
        </div>
        <div className="divider" />
        <div className="grid gap-4 md:grid-cols-4">
          <div className="space-y-3 md:col-span-2">
            {shared ? <EditableBar sheet={sheet} which="mana" label="Barra única — Mana e Vida" gm={gm} /> : (<><EditableBar sheet={sheet} which="hp" label="Vida" gm={gm} /><EditableBar sheet={sheet} which="mana" label="Mana" gm={gm} /></>)}
            {shared && <p className="text-xs text-arcane-400">A Mana do Forjado é também a sua Vida (barra compartilhada).</p>}
            {priv && <p className="text-xs text-red-300">🩸 Sangrando mana por privação: −5% do máximo por turno até a barra voltar a 100%.</p>}
            {sheet.mana_blocked && <p className="text-xs text-amber-300">⚠ Mana bloqueada por um efeito ativo.</p>}
          </div>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm md:col-span-2">
            <dt className="text-parch-500">Nível</dt><dd><EditableLevel sheet={sheet} gm={gm} /></dd>
            <dt className="text-parch-500">XP</dt><dd className="tabular-nums">{xpNeeded === null ? sheet.xp : `${sheet.xp} / ${xpNeeded}`}</dd>
            <dt className="text-parch-500">Sanidade</dt><dd><EditableSanity sheet={sheet} gm={gm} /></dd>
            <dt className="text-parch-500">Dado de AA</dt><dd>{sheet.aa_dice_count}d{sheet.aa_dice_sides}</dd>
            <dt className="text-parch-500">Velocidade</dt><dd>{sheet.speed_mps} m/s <span className="text-xs text-parch-500">({sheet.speed_mps * campaign.turn_seconds} m/turno)</span></dd>
            <dt className="text-parch-500">Força de Massa</dt><dd>{sheet.mass_force ?? "—"}</dd>
            <dt className="text-parch-500">Alcance padrão</dt><dd><EditableField sheet={sheet} field="reach_m" gm={gm} suffix=" m" /></dd>
            <dt className="text-parch-500">Regeneração</dt><dd>{campaign.regen_hp} PV e {campaign.regen_mana} Mana / {campaign.regen_interval_turns === 1 ? "turno" : `${campaign.regen_interval_turns} turnos`}</dd>
            {(gm || sheet.special_combat_notes) && (<><dt className="text-parch-500">Condições</dt><dd><EditableField sheet={sheet} field="special_combat_notes" gm={gm} empty="Adicionar" /></dd></>)}
          </dl>
        </div>
        {race && (
          <details className="mt-4 rounded-md border border-ink-600 p-3 text-sm"><summary className="cursor-pointer text-gold-300">Raça: {race.name}{variant ? ` — ${variant.name}` : ""}</summary>
            <p className="mt-2 text-parch-300">{race.description}</p>
            {race.notes && <p className="mt-2 whitespace-pre-line text-xs text-parch-500">{race.notes}</p>}
            {variant?.description && <p className="mt-2 border-t border-ink-700 pt-2 text-parch-300"><b>{variant.name}:</b> {variant.description}</p>}</details>)}
      </Card>

      {/* Um único encaixe para todos os cards: cada um sobe até o de cima, sem buracos entre blocos. */}
      <Masonry maxCols={2} items={[
        { key: "retrato", node: <Card title="Retrato"><SheetPortrait sheet={sheet} gm={gm} canEdit={gm || canEditText} /></Card> },
        ...(gm ? [{ key: "dono", node: <Card title="Dono da ficha"><SheetOwnership sheet={sheet} players={players} limit={campaign.max_sheets_per_player} ownerName={owner?.display_name ?? null} /></Card> }] : []),
        ...(gm ? [{ key: "estado", node: <Card title="Estado da ficha"><StatusPanel sheet={sheet} /></Card> }] : []),
        ...(gm ? [{ key: "recursos", node: <Card title="Vida, mana e sanidade"><ResourcePanel sheet={sheet} race={ctx} /></Card> }] : []),
        ...(gm ? [{ key: "nivel", node: <Card title="Nível e experiência"><LevelPanel sheet={sheet} xpNeeded={xpNeeded} canConvert={sheet.progression_slug !== "druida_puro" && sheet.status !== "morta"} /></Card> }] : []),
        ...(gm ? [{ key: "modificadores", node: <Card title="Modificadores e efeitos"><ModifiersSection sheet={sheet} mods={(cm ?? []) as CharModifier[]} /></Card> }] : []),
        ...(gm && hasBar ? [{ key: "sangramento", node: <Card title="Sangramento"><BleedingPanel sheet={sheet} grades={(gr ?? []) as BleedGradeRow[]} bleedings={bleedings} bar={barMax} turnBase={sessionStart} /></Card> }] : []),
        ...(gm && ctx.manaIsLife ? [{ key: "forjado", node: <Card title="Forjado — absorção de mana e núcleo"><ForgedPanel sheet={sheet} absorptions={(ab0 ?? []) as Absorption[]} others={others} turnSeconds={campaign.turn_seconds} /></Card> }] : []),
        ...(!gm && hasBar && bleedings.some((b) => b.active) ? [{ key: "sangrando", node: <Card title="Sangramentos ativos"><ul className="text-sm">{bleedings.filter((b) => b.active).map((b) => <li key={b.id}>{b.kind === "queimadura" ? `Queimadura — ${b.flat_damage} por turno${b.turns_left ? ` (${b.turns_left} turno(s) restantes)` : " (até ser tratada)"}` : b.kind === "privacao" ? "Privação de mana (5%/turno)" : `Grau ${b.grade}${b.rate_percent ? ` — ${b.rate_percent}%/turno` : " — morte iminente"}`}</li>)}</ul></Card> }] : []),
        { key: "feiticos", node: <Card title="Feitiços"><SpellsSection sheet={sheet} owned={ownedSpells} catalog={spellCat} gm={gm} race={ctx} deck={ownedItems.some((x) => x.item.properties?.mechanic === "baralho_arcano")} /></Card> },
        { key: "bencaos", node: <Card title="Bênçãos"><BlessingsSection sheet={sheet} owned={ownedBless} catalog={blessCat} gm={gm} rights={rights} groupNames={groupTitles(gn)} /></Card> },
        { key: "itens", node: <Card title="Equipamentos e itens"><ItemsSection sheet={sheet} owned={ownedItems} catalog={itemCat} gm={gm} targets={targets} turnSeconds={campaign.turn_seconds} turn={campaign.current_turn} turnBase={sessionStart} blessings={blessCat.map((b) => b.name)} /></Card> },
        { key: "contratos", node: <Card title="Contratos"><ContractsSection sheet={sheet} owned={(cc ?? []) as CharContract[]} gm={gm} /></Card> },
        { key: "descricao", node: <SheetTextCard sheet={sheet} field="description" gm={gm} canEdit={gm || canEditText} /> },
        { key: "mochila", node: <SheetTextCard sheet={sheet} field="inventory_text" gm={gm} canEdit={gm || canEditText} /> },
        ...(gm || !!sheet.narrative_notes ? [{ key: "narrativa", node: <SheetTextCard sheet={sheet} field="narrative_notes" gm={gm} canEdit={gm} /> }] : []),
        { key: "historico", node: <Card title="Histórico de alterações"><LogSection log={(lg ?? []) as LogRow[]} gm={gm} turnBase={sessionStart} /></Card> },
      ]} />
    </div>
  );
}
