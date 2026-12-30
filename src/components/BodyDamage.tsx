"use client";
import { useState } from "react";
import { Msg, newKey, useRpc } from "./client";
import { BodyStatus, bodyNumbers } from "./BodyFigure";
import { EditableResource } from "./EditableStats";
import { PARTS, partState, type PartId } from "@/domain/body";
import type { Sheet } from "@/lib/types";

type Result = { applied: number; part: PartId; left?: number; severed?: boolean; grade?: number | null; dead?: boolean; disconnected?: boolean; pumpkin?: boolean; corpse?: boolean };
const RACES: [string, string][] = [["humano", "Humano"], ["anao", "Anão"], ["druida", "Druída"], ["profano", "Profano"], ["druida_puro", "Druída Puro"]];

/** Dano em uma parte do corpo, com a sugestão de sangramento para o Mestre confirmar. */
export function PartDamage({ sheet, part, setPart }: { sheet: Sheet; part: PartId; setPart: (p: PartId) => void }) {
  const { run, busy, msg, setMsg } = useRpc();
  const [n, setN] = useState(""); const [kind, setKind] = useState("fisico"); const [cut, setCut] = useState(false);
  const [bleed, setBleed] = useState<{ grade: number; part: string } | null>(null);
  const v = Number(n); const okN = n !== "" && Number.isInteger(v) && v > 0;
  const label = (p: PartId) => PARTS.find((x) => x.id === p)!.label;
  async function hit() {
    setBleed(null);
    const r = await run("part_damage", { p_character: sheet.id, p_part: part, p_amount: v, p_kind: kind, p_cut: cut, p_key: newKey() });
    if (!r.ok) return;
    const d = r.data as Result; setN("");
    const bits = [`${label(d.part)}: ${d.applied} de dano`];
    if (d.pumpkin && d.applied === 0) bits.push("a abóbora é imune a físico");
    if (d.severed) bits.push("parte decepada");
    else if (d.left === 0) bits.push(PARTS.find((x) => x.id === d.part)!.zero);
    if (d.disconnected) bits.push("cadáver destruído, desconexão automática");
    if (d.dead) bits.push("Vida zerada");
    setMsg({ kind: "ok", text: bits.join(" · ") + "." });
    if (d.grade) setBleed({ grade: d.grade, part: label(d.part) });
  }
  if (sheet.status === "morta") return null;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1">
        <select aria-label={`Parte do corpo de ${sheet.name}`} className="input w-40 !py-1" value={part} onChange={(e) => setPart(e.target.value as PartId)}>
          {PARTS.map((p) => <option key={p.id} value={p.id}>{sheet.corpse && p.id === "cabeca" ? "Abóbora" : p.label}</option>)}
        </select>
        <input aria-label={`Dano em ${sheet.name}, já sem a mitigação`} className="input w-16 !py-1" inputMode="numeric" placeholder="Dano" value={n} onChange={(e) => setN(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && okN && !busy) void hit(); }} />
        <select aria-label="Tipo de dano" className="input w-28 !py-1" value={kind} onChange={(e) => setKind(e.target.value)}><option value="fisico">Físico</option><option value="magico">Mágico</option></select>
        <label className="flex items-center gap-1 text-xs text-parch-300"><input type="checkbox" checked={cut} onChange={(e) => setCut(e.target.checked)} /> corte/perfuração</label>
        <button className="btn btn-sm btn-danger" disabled={busy || !okN} onClick={hit}>Acertar</button>
      </div>
      {bleed && <button className="btn btn-sm" disabled={busy} onClick={async () => { const r = await run("add_bleeding", { p_char: sheet.id, p_grade: bleed.grade, p_note: bleed.part, p_key: newKey() }, `Sangramento de grau ${bleed.grade} iniciado.`); if (r.ok) setBleed(null); }}>🩸 Aplicar sangramento grau {bleed.grade}</button>}
      <Msg m={msg} />
    </div>
  );
}

function CorpseControls({ sheet }: { sheet: Sheet }) {
  const { run, busy, msg } = useRpc();
  const [race, setRace] = useState("humano"); const [level, setLevel] = useState("1"); const [name, setName] = useState("");
  if (sheet.corpse) return (
    <div className="space-y-1">
      <button className="btn btn-sm" disabled={busy} onClick={() => run("corpse_set", { p_character: sheet.id }, "Desconectado do cadáver.")}>🎃 Desconectar do cadáver</button>
      <Msg m={msg} />
    </div>);
  return (
    <details className="text-sm"><summary className="cursor-pointer text-gold-300">🎃 Possuir cadáver</summary>
      <div className="mt-2 flex flex-wrap items-center gap-1">
        <input aria-label="Nome do morto" className="input w-36 !py-1" placeholder="Nome do morto" value={name} onChange={(e) => setName(e.target.value)} />
        <select aria-label="Raça do morto" className="input w-32 !py-1" value={race} onChange={(e) => setRace(e.target.value)}>{RACES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <input aria-label="Nível do morto" className="input w-16 !py-1" inputMode="numeric" value={level} onChange={(e) => setLevel(e.target.value)} />
        <button className="btn btn-sm" disabled={busy || !(Number(level) >= 1 && Number(level) <= 21)} onClick={() => run("corpse_set", { p_character: sheet.id, p_race: race, p_level: Number(level), p_name: name }, "Cadáver possuído.")}>Possuir</button>
      </div>
      <Msg m={msg} />
    </details>
  );
}

/** O corpo na ficha: clique numa parte para ver quanto ela aguenta; o Mestre aplica o dano ali mesmo. */
export function SheetBody({ sheet, gm, harvest }: { sheet: Sheet; gm: boolean; harvest: boolean }) {
  const [part, setPart] = useState<PartId>("tronco");
  const { run, busy, msg } = useRpc();
  const { wounds, v } = bodyNumbers(sheet);
  const s = partState(wounds, v, part);
  const wounded = Object.keys(sheet.body ?? {}).length > 0;
  return (
    <div className="space-y-2">
      <BodyStatus sheet={sheet} className="h-64" selected={part} onSelect={setPart}
        hp={<EditableResource sheet={sheet} which={sheet.hp_current === null && sheet.mana_current !== null ? "mana" : "hp"} gm={gm} />}
        mana={<EditableResource sheet={sheet} which="mana" gm={gm} />}>
        {v > 0 && <p className="border-t border-ink-700 pt-1 text-xs text-parch-300">{sheet.corpse && part === "cabeca" ? "Abóbora: só o dano mágico atinge, e tira a sua Vida." : `${s.label}: ${s.severed ? "decepada" : `aguenta ${s.left} de ${s.cap}`} · zerada: ${s.zero}`}</p>}
      </BodyStatus>
      {gm && v > 0 && <PartDamage sheet={sheet} part={part} setPart={setPart} />}
      {gm && (harvest || sheet.corpse) && <CorpseControls sheet={sheet} />}
      {gm && wounded && <button className="btn btn-sm" disabled={busy} onClick={() => { if (window.confirm("Recompor o corpo? Zera as feridas e os membros decepados, sem mudar a Vida.")) void run("body_reset", { p_character: sheet.id }, "Corpo recomposto."); }}>Recompor corpo</button>}
      <Msg m={msg} />
    </div>
  );
}
