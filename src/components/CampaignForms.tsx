"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Msg, useRpc } from "./client";
import type { Creature, Race, Variant } from "@/lib/types";

const ROMAN = ["I", "II", "III", "IV", "V"];

export function JoinCampaignForm() {
  const { run, busy, msg } = useRpc(); const router = useRouter(); const [code, setCode] = useState("");
  return (
    <form className="space-y-2" onSubmit={async (e) => { e.preventDefault(); const r = await run("join_campaign", { p_code: code.replace(/\s/g, "").toLowerCase() }); if (r.ok) router.push(`/campanha/${r.data}`); }}>
      <label className="label" htmlFor="code">Código de convite</label>
      <div className="flex gap-2"><input id="code" className="input" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={code} onChange={(e) => setCode(e.target.value)} required /><button className="btn btn-primary" disabled={busy}>Entrar</button></div>
      <Msg m={msg} />
    </form>
  );
}
export function CreateCampaignForm() {
  const { run, busy, msg } = useRpc(); const router = useRouter();
  return (
    <form className="space-y-2" onSubmit={async (e) => {
      e.preventDefault(); const f = new FormData(e.currentTarget);
      const [hh, mm] = String(f.get("time") || "06:00").split(":").map(Number);
      const r = await run("create_campaign", { p_name: String(f.get("name")), p_description: String(f.get("description") ?? ""),
        p_season: String(f.get("season")), p_day: Number(f.get("day")), p_year: Number(f.get("year")), p_seconds: (hh || 0) * 3600 + (mm || 0) * 60 });
      if (r.ok) router.push(`/campanha/${r.data}`);
    }}>
      <div><label className="label" htmlFor="cn">Nome da campanha</label><input id="cn" name="name" className="input" required maxLength={120} /></div>
      <div><label className="label" htmlFor="cd">Descrição</label><textarea id="cd" name="description" className="input" rows={2} /></div>
      <fieldset className="rounded-md border border-ink-600 p-2">
        <legend className="label px-1">Início da campanha (calendário de Arkhavel)</legend>
        <div className="grid grid-cols-2 gap-2">
          <div><label className="label" htmlFor="cs">Estação</label><select id="cs" name="season" className="input" defaultValue="Inverno">{["Inverno", "Primavera", "Verão", "Outono"].map((x) => <option key={x}>{x}</option>)}</select></div>
          <div><label className="label" htmlFor="cday">Dia (1 a 90)</label><input id="cday" name="day" type="number" min={1} max={90} defaultValue={69} className="input" required /></div>
          <div><label className="label" htmlFor="cy">Ano</label><input id="cy" name="year" type="number" defaultValue={44} className="input" required /></div>
          <div><label className="label" htmlFor="ct">Hora</label><input id="ct" name="time" type="time" defaultValue="06:00" className="input" required /></div>
        </div>
        <p className="mt-1 text-xs text-parch-500">4 estações de 90 dias, começando pelo Inverno. O ano 0 é o do Clube de Tarot e da criação de Arkhavel (anos negativos são anteriores). O Grande Eclipse acontece a cada 22 anos, antes e depois do ano 0, no 1º dia da Primavera.</p>
      </fieldset>
      <button className="btn btn-primary" disabled={busy}>Criar campanha</button><Msg m={msg} />
    </form>
  );
}
function RaceFields({ races, variants, onRace, race }: { races: Race[]; variants: Variant[]; race: string; onRace: (s: string) => void }) {
  const vs = variants.filter((v) => v.race_slug === race);
  return (
    <>
      <div><label className="label" htmlFor="race">Raça</label>
        <select id="race" name="race" className="input" value={race} onChange={(e) => onRace(e.target.value)} required>{races.map((r) => <option key={r.slug} value={r.slug}>{r.name}</option>)}</select></div>
      {vs.length > 0 && (<div><label className="label" htmlFor="variant">Variante</label>
        <select key={race} id="variant" name="variant" className="input" defaultValue=""><option value="">— nenhuma —</option>{vs.map((v) => <option key={v.slug} value={v.slug}>{v.name}</option>)}</select></div>)}
    </>
  );
}
/** Jogador: raça, descrição e inventário inicial. Nível/Vida/Mana são definidos pelo Mestre. */
export function CreateSheetForm({ campaignId, races, variants, limit, used }: { campaignId: string; races: Race[]; variants: Variant[]; limit: number; used: number }) {
  const { run, busy, msg } = useRpc(); const [race, setRace] = useState(races[0]?.slug ?? "");
  const full = used >= limit;
  return (
    <form className="space-y-2" onSubmit={async (e) => {
      e.preventDefault(); const form = e.currentTarget; const f = new FormData(form);
      const r = await run("create_player_sheet", { p_campaign: campaignId, p_name: String(f.get("name")), p_race: race, p_variant: String(f.get("variant") ?? "") || null, p_description: String(f.get("description") ?? ""), p_inventory_text: String(f.get("inventory") ?? "") }, "Ficha criada. Ela aguarda a aprovação do Mestre.");
      if (r.ok) form.reset();
    }}>
      <p className="text-xs text-parch-500">Fichas criadas: {used} de {limit} (inclui pendentes e mortas).</p>
      <div><label className="label" htmlFor="nm">Nome do personagem</label><input id="nm" name="name" className="input" required maxLength={120} disabled={full} /></div>
      <RaceFields races={races} variants={variants} race={race} onRace={setRace} />
      <div><label className="label" htmlFor="ds">Descrição</label><textarea id="ds" name="description" className="input" rows={3} disabled={full} /></div>
      <div><label className="label" htmlFor="inv">Inventário inicial</label><textarea id="inv" name="inventory" className="input" rows={3} disabled={full} /></div>
      <button className="btn btn-primary" disabled={busy || full}>Criar ficha</button>{full && <p className="text-sm text-red-300">Limite atingido.</p>}<Msg m={msg} />
    </form>
  );
}
/** Mestre: ficha privada de NPC (nunca aparece para jogadores).
 *  Profano: escolhe um do bestiário (o contrato dele vai para a ficha) ou "Original", com contrato único. */
export function CreateNpcForm({ campaignId, races, variants, creatures }: { campaignId: string; races: Race[]; variants: Variant[]; creatures: Creature[] }) {
  const { run, busy, msg } = useRpc(); const router = useRouter(); const [race, setRace] = useState(races[0]?.slug ?? "");
  const [creatureId, setCreatureId] = useState(""); const [name, setName] = useState(""); const [title, setTitle] = useState("");
  const profane = race === "profano";
  const creature = profane ? creatures.find((c) => c.id === creatureId) : undefined;
  const titleOf = (c?: Creature) => (c?.periculosidade ? `Periculosidade ${ROMAN[c.periculosidade - 1]}` : "");
  function pick(id: string) {
    const next = creatures.find((c) => c.id === id);
    // preenche nome e epíteto, sem apagar o que o Mestre escreveu
    if (!name || name === creature?.name) setName(next?.name ?? "");
    if (!title || title === titleOf(creature)) setTitle(titleOf(next));
    setCreatureId(id);
  }
  return (
    <form className="space-y-2" onSubmit={async (e) => {
      e.preventDefault(); const f = new FormData(e.currentTarget);
      const text = (k: string) => String(f.get(k) ?? "");
      const original = profane && !creature;
      const r = await run("create_npc_sheet", {
        p_campaign: campaignId, p_name: name, p_race: race, p_variant: text("variant") || null, p_level: Number(f.get("level")),
        p_title: title, p_description: text("description"), p_creature: creature?.id ?? null,
        p_contract_name: original ? text("contractName") || null : null, p_contract: original ? text("contract") || null : null,
        p_periculosidade: original && text("periculosidade") ? Number(text("periculosidade")) : null });
      if (r.ok) router.push(`/campanha/${campaignId}/fichas/${r.data}`);
    }}>
      <div className="grid gap-2 sm:grid-cols-2">
        <RaceFields races={races} variants={variants} race={race} onRace={(v) => { setRace(v); setCreatureId(""); }} />
        {profane && (
          <div><label className="label" htmlFor="ncr">Profano</label>
            <select id="ncr" className="input" value={creatureId} onChange={(e) => pick(e.target.value)}>
              <option value="">Original (único)</option>
              {creatures.map((c) => <option key={c.id} value={c.id}>{c.name}{c.periculosidade ? ` — ${ROMAN[c.periculosidade - 1]}` : ""}</option>)}
            </select></div>)}
        <div><label className="label" htmlFor="nn">Nome</label><input id="nn" className="input" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div><label className="label" htmlFor="nt">Epíteto / linha de apresentação</label><input id="nt" className="input" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div><label className="label" htmlFor="nl">Nível (1–21)</label><input id="nl" name="level" type="number" min={1} max={21} defaultValue={1} className="input" required /></div>
      </div>
      {creature && (
        <div className="rounded-md border border-ink-600 p-2 text-sm">
          <b className="text-gold-300">{creature.contract_name || `Contrato — ${creature.name}`}</b>
          <p className="mt-1 whitespace-pre-line text-parch-300">{creature.contract || "Sem contrato escrito no bestiário."}</p>
        </div>)}
      {profane && !creature && (
        <div className="grid gap-2 sm:grid-cols-2">
          <div><label className="label" htmlFor="ncn">Nome do contrato</label><input id="ncn" name="contractName" className="input" maxLength={120} /></div>
          <div><label className="label" htmlFor="npe">Periculosidade</label>
            <select id="npe" name="periculosidade" className="input" defaultValue=""><option value="">—</option>{ROMAN.map((r, i) => <option key={r} value={i + 1}>{r}</option>)}</select></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="nct">Contrato</label><textarea id="nct" name="contract" className="input" rows={3} /></div>
        </div>)}
      <div><label className="label" htmlFor="nd">Descrição</label><textarea id="nd" name="description" className="input" rows={2} /></div>
      <button className="btn btn-primary" disabled={busy}>Gerar ficha privada</button><Msg m={msg} />
    </form>
  );
}
