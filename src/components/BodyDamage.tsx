"use client";
import { useState } from "react";
import { Msg, newKey, useRpc } from "./client";
import { BodyStatus, bodyNumbers } from "./BodyFigure";
import { EditableResource } from "./EditableStats";
import { PARTS, partState, type PartId } from "@/domain/body";
import type { Sheet } from "@/lib/types";

type Result = { applied: number; part: PartId; left?: number; severed?: boolean; grade?: number | null; bleeding?: boolean; dead?: boolean; disconnected?: boolean; pumpkin?: boolean; corpse?: boolean };
const RACES: [string, string][] = [["humano", "Humano"], ["anao", "Anão"], ["druida", "Druída"], ["profano", "Profano"], ["druida_puro", "Druída Puro"]];

/** Dano em uma parte do corpo: todo dano registrado conta e sangra. Exceções (imunidades) o Mestre nem registra,
 * por isso p_cut vai sempre ligado e o tipo vai como mágico, o único que a abóbora de um cadáver sente. */
export function PartDamage({ sheet, part, setPart, split = !!sheet.corpse }: { sheet: Sheet; part: PartId; setPart: (p: PartId) => void; split?: boolean }) {
  const { run, busy, msg, setMsg } = useRpc();
  const [n, setN] = useState("");
  const v = Number(n); const okN = n !== "" && Number.isInteger(v) && v > 0;
  const label = (p: PartId) => PARTS.find((x) => x.id === p)!.label;
  async function hit() {
    const r = await run("part_damage", { p_character: sheet.id, p_part: part, p_amount: v, p_kind: "magico", p_cut: true, p_key: newKey() });
    if (!r.ok) return;
    const d = r.data as Result; setN("");
    const bits = [`${label(d.part)}: ${d.applied} de dano`];
    if (d.severed) bits.push("parte decepada");
    else if (d.left === 0) bits.push(PARTS.find((x) => x.id === d.part)!.zero);
    if (d.disconnected) bits.push("cadáver destruído, desconexão automática");
    if (d.bleeding) bits.push(`sangramento de grau ${d.grade} iniciado`);
    if (d.dead) bits.push("Vida zerada");
    setMsg({ kind: "ok", text: bits.join(" · ") + "." });
  }
  if (sheet.status === "morta") return null;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-center gap-1">
        <select aria-label={`Parte do corpo de ${sheet.name}`} className="input w-36 !py-1" value={part} onChange={(e) => setPart(e.target.value as PartId)}>
          {PARTS.map((p) => <option key={p.id} value={p.id}>{split && p.id === "cabeca" ? "Abóbora" : p.label}</option>)}
        </select>
        <input aria-label={`Dano em ${sheet.name}, já sem a mitigação`} className="input w-16 !py-1" inputMode="numeric" placeholder={split && part === "cabeca" ? "Mágico" : "Dano"} value={n} onChange={(e) => setN(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && okN && !busy) void hit(); }} />
        <button className="btn btn-sm btn-danger" disabled={busy || !okN} onClick={hit}>Acertar</button>
      </div>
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
  // nada destacado até clicar numa parte; o dano vai no tronco por padrão
  const [picked, setPart] = useState<PartId | null>(null); const part = picked ?? "tronco";
  const { run, busy, msg } = useRpc();
  const { wounds, v } = bodyNumbers(sheet);
  const s = partState(wounds, v, part);
  const split = harvest || !!sheet.corpse;
  const wounded = Object.keys(sheet.body ?? {}).length > 0;
  return (
    <div className="space-y-2">
      <BodyStatus sheet={sheet} stacked split={split} className="h-72 w-72" selected={picked ?? undefined} onSelect={setPart}
        hp={<EditableResource sheet={sheet} which={sheet.hp_current === null && sheet.mana_current !== null ? "mana" : "hp"} gm={gm} />}
        mana={<EditableResource sheet={sheet} which="mana" gm={gm} />}>
        {v > 0 && picked && <p className="text-xs text-parch-500">{split && part === "cabeca" ? "Abóbora: guarda a sua Vida. Só o dano mágico atinge."
          : `${s.label}: ${s.severed ? "decepada" : `aguenta ${s.left} de ${s.cap}`} · ${split ? "desgaste do corpo, não tira Vida" : `zerada: ${s.zero}`}`}</p>}
      </BodyStatus>
      {gm && v > 0 && <PartDamage sheet={sheet} part={part} setPart={setPart} split={split} />}
      {gm && (harvest || sheet.corpse) && <CorpseControls sheet={sheet} />}
      {gm && wounded && <button className="btn btn-sm" disabled={busy} onClick={() => { if (window.confirm("Recompor o corpo? Zera as feridas e os membros decepados, sem mudar a Vida.")) void run("body_reset", { p_character: sheet.id }, "Corpo recomposto."); }}>Recompor corpo</button>}
      <Msg m={msg} />
    </div>
  );
}
