"use client";
import { useState } from "react";
import { Msg, newKey, useRpc } from "./client";
import type { Sheet, Spell } from "@/lib/types";

export type CombatSpells = { spells: Spell[]; deck: boolean };

/** Dano, cura, Mana e feitiços de um participante sem abrir a ficha. Uma linha para os números; os feitiços abrem sob demanda. */
export function QuickActions({ sheet, data }: { sheet: Sheet; data?: CombatSpells }) {
  const { run, busy, msg, setMsg } = useRpc();
  const [n, setN] = useState(""); const [panel, setPanel] = useState<"" | "feitico" | "mais">("");
  const [spellId, setSpellId] = useState(""); const [roll, setRoll] = useState(""); const [inv, setInv] = useState("");
  const v = Number(n); const okN = n !== "" && Number.isInteger(v) && v > 0;
  const dead = sheet.status === "morta";
  const spell = data?.spells.find((s) => s.id === spellId);
  const rollN = Number(roll); const okRoll = Number.isInteger(rollN) && rollN >= 1 && rollN <= (data?.deck ? 6 : 20);
  const done = (r: { ok: boolean }, text: string) => { if (r.ok) { setN(""); setMsg({ kind: "ok", text }); } };
  const damage = async () => done(await run("apply_damage", { p_character: sheet.id, p_amount: v, p_key: newKey(), p_kind: "fisico", p_override: true }), `−${v} de Vida`);
  const heal = async () => done(await run("heal", { p_character: sheet.id, p_amount: v, p_key: newKey() }), `+${v} de Vida`);
  const spend = async () => done(await run("set_resources", { p_character: sheet.id, p_mana: Math.max(0, (sheet.mana_current ?? 0) - v), p_reason: "Gasto em combate" }), `−${v} de Mana`);
  const restore = async () => done(await run("restore_mana", { p_character: sheet.id, p_amount: v, p_key: newKey() }), `+${v} de Mana`);
  async function cast() {
    if (!spell) return;
    const r = await run("cast_spell", { p_character: sheet.id, p_spell: spell.id, p_roll: rollN, p_key: newKey(), ...(spell.cost_step ? { p_invested: Number(inv) } : {}) });
    if (r.ok) { setRoll(""); setInv(""); setMsg({ kind: "ok", text: `${spell.name}: custo ${r.data.cost} · Mana ${r.data.mana_before} → ${r.data.mana_after}` }); }
  }
  if (dead) return null;
  return (
    <div className="mt-2 space-y-2">
      <div className="flex flex-wrap items-center gap-1">
        <input aria-label={`Valor para ${sheet.name}`} className="input w-16 !py-1" inputMode="numeric" placeholder="0" value={n} onChange={(e) => setN(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && okN && !busy) void damage(); }} />
        <button className="btn btn-sm btn-danger" disabled={busy || !okN} onClick={damage}>Dano</button>
        <button className="btn btn-sm" disabled={busy || !okN} onClick={heal}>Cura</button>
        <button className="btn btn-sm" disabled={busy || !okN || sheet.mana_current === null} onClick={spend}>− Mana</button>
        <button className="btn btn-sm" disabled={busy || !okN || sheet.mana_current === null} onClick={restore}>+ Mana</button>
        {!!data?.spells.length && <button className="btn btn-sm" aria-expanded={panel === "feitico"} onClick={() => setPanel(panel === "feitico" ? "" : "feitico")}>✦ Feitiço</button>}
        {sheet.kind === "mestre" && <button className="btn btn-sm" aria-expanded={panel === "mais"} title="Mudar a Vida máxima" onClick={() => setPanel(panel === "mais" ? "" : "mais")}>Vida máx.</button>}
      </div>
      {panel === "mais" && (
        <div className="flex flex-wrap items-center gap-1 text-xs text-parch-500">
          <span>Use o número ao lado:</span>
          <button className="btn btn-sm" disabled={busy || !okN} onClick={async () => done(await run("adjust_max_hp", { p_character: sheet.id, p_delta: v }), `+${v} de Vida máxima e atual`)}>Aumentar máximo</button>
          <button className="btn btn-sm" disabled={busy || !okN} onClick={async () => done(await run("adjust_max_hp", { p_character: sheet.id, p_delta: -v }), `−${v} de Vida máxima`)}>Reduzir máximo</button>
        </div>)}
      {panel === "feitico" && data && (
        <div className="flex flex-wrap items-center gap-1">
          <select aria-label="Feitiço" className="input w-56 !py-1" value={spellId} onChange={(e) => setSpellId(e.target.value)}>
            <option value="">Escolha o feitiço…</option>
            {data.spells.map((s) => <option key={s.id} value={s.id}>{s.name} — {s.cost_step ? `×${s.cost_step}` : s.mana_cost} mana{s.cd !== null ? ` · CD ${s.cd}` : ""}</option>)}
          </select>
          {spell?.cost_step ? <input aria-label="Mana investida" className="input w-24 !py-1" inputMode="numeric" placeholder="Mana" value={inv} onChange={(e) => setInv(e.target.value)} /> : null}
          <input aria-label={data.deck ? "Resultado do 1d6" : "Resultado do d20"} className="input w-20 !py-1" inputMode="numeric" placeholder={data.deck ? "1d6" : "d20"} value={roll} onChange={(e) => setRoll(e.target.value)} />
          <button className="btn btn-sm btn-primary" disabled={busy || !spell || !okRoll || (!!spell?.cost_step && !(Number(inv) > 0))} onClick={cast}>Usar</button>
        </div>)}
      <Msg m={msg} />
    </div>
  );
}
