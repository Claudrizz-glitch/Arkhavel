"use client";
import { useState } from "react";
import { Msg, useRpc } from "./client";
import { Bar } from "./ui";

export type CombatAnimal = { id: string; encounter_id: string; creature_id: string | null; name: string; hp_current: number; hp_max: number };
export type AnimalOption = { id: string; name: string; base_hp: number; peculiarity: string; damage: string };

/** Animais do bestiário no combate, sem ficha: Vida base, dano, cura e a regeneração normal da campanha. Só o Mestre vê. */
export function CombatAnimals({ encounterId, animals, options }: { encounterId: string; animals: CombatAnimal[]; options: AnimalOption[] }) {
  const { run, busy, msg } = useRpc();
  const [id, setId] = useState(""); const [count, setCount] = useState("1");
  const n = Number(count);
  return (
    <div className="mt-3 space-y-2 border-t border-ink-700 pt-3">
      <h3 className="font-display text-gold-300">Animais</h3>
      {animals.length > 0 && <ul className="grid gap-2 sm:grid-cols-2">{animals.map((a) => (
        <AnimalRow key={a.id} animal={a} info={options.find((o) => o.id === a.creature_id)} />))}</ul>}
      <div className="flex flex-wrap items-center gap-1">
        <select aria-label="Animal" className="input w-60 !py-1" value={id} onChange={(e) => setId(e.target.value)}>
          <option value="">Adicionar animal…</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.name} — {o.base_hp} de Vida</option>)}
        </select>
        <input aria-label="Quantidade" className="input w-16 !py-1" inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value)} />
        <button className="btn btn-sm" disabled={busy || !id || !Number.isInteger(n) || n < 1 || n > 20}
          onClick={async () => { const r = await run("encounter_add_animal", { p_encounter: encounterId, p_creature: id, p_count: n }); if (r.ok) { setId(""); setCount("1"); } }}>Adicionar</button>
        <Msg m={msg} />
      </div>
    </div>
  );
}

function AnimalRow({ animal, info }: { animal: CombatAnimal; info?: AnimalOption }) {
  const { run, busy, msg } = useRpc(); const [value, setValue] = useState("");
  const v = Number(value); const ok = value !== "" && Number.isInteger(v) && v > 0;
  const hit = async (delta: number) => { const r = await run("encounter_animal_hp", { p_id: animal.id, p_delta: delta }); if (r.ok) setValue(""); };
  return (
    <li className="space-y-1 rounded-md border border-ink-600 p-2">
      <div className="flex items-center justify-between gap-2">
        <b className="font-display">{animal.name}{animal.hp_current === 0 && <span className="badge ml-2 border-wine-400">abatido</span>}</b>
        <button className="btn btn-sm btn-danger" aria-label={`Tirar ${animal.name} do combate`} title="Tirar do combate" disabled={busy}
          onClick={() => { if (window.confirm(`Tirar ${animal.name} deste combate?`)) run("encounter_remove_animal", { p_id: animal.id }); }}>✕</button>
      </div>
      <Bar label="Vida" current={animal.hp_current} max={animal.hp_max} tone="hp" />
      {info?.damage && <p className="text-sm"><b className="text-gold-300">Ataca:</b> {info.damage}</p>}
      {info?.peculiarity && <p className="text-xs text-parch-500">{info.peculiarity}</p>}
      <div className="flex flex-wrap items-center gap-1">
        <input aria-label={`Valor para ${animal.name}`} className="input w-16 !py-1" inputMode="numeric" placeholder="0" value={value}
          onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && ok && !busy) void hit(-v); }} />
        <button className="btn btn-sm btn-danger" disabled={busy || !ok} onClick={() => hit(-v)}>Dano</button>
        <button className="btn btn-sm" disabled={busy || !ok} onClick={() => hit(v)}>Cura</button>
      </div>
      <Msg m={msg} />
    </li>
  );
}
