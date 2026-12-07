"use client";
import { useState } from "react";
import { Msg, useRpc } from "./client";
import { Bar } from "./ui";
import type { AnimalOption } from "./CombatAnimals";

export type Pet = { id: string; name: string; hp_current: number; hp_max: number; creatures: { name: string; peculiarity: string } | null };

/** Animais do bestiário anexados à ficha. O jogador só vê; o Mestre ajusta Vida, nome e vínculo. A regeneração é a da campanha. */
export function Pets({ characterId, pets, options, gm }: { characterId: string; pets: Pet[]; options: AnimalOption[]; gm: boolean }) {
  const { run, busy, msg } = useRpc();
  const [id, setId] = useState(""); const [name, setName] = useState("");
  return (
    <div className="space-y-3">
      {pets.length === 0 ? <p className="text-sm text-parch-500">Nenhum pet.</p> : <ul className="space-y-2">{pets.map((p) => <PetRow key={p.id} pet={p} gm={gm} />)}</ul>}
      {gm && (
        <div className="flex flex-wrap items-center gap-1 border-t border-ink-700 pt-3">
          <select aria-label="Animal" className="input w-60 !py-1" value={id} onChange={(e) => setId(e.target.value)}>
            <option value="">Adicionar pet…</option>
            {options.map((o) => <option key={o.id} value={o.id}>{o.name} — {o.base_hp} de Vida</option>)}
          </select>
          <input aria-label="Nome do pet" className="input w-40 !py-1" placeholder="Nome (opcional)" value={name} onChange={(e) => setName(e.target.value)} />
          <button className="btn btn-sm" disabled={busy || !id}
            onClick={async () => { const r = await run("pet_add", { p_character: characterId, p_creature: id, p_name: name }); if (r.ok) { setId(""); setName(""); } }}>Adicionar</button>
          <Msg m={msg} />
        </div>
      )}
    </div>
  );
}

function PetRow({ pet, gm }: { pet: Pet; gm: boolean }) {
  const { run, busy, msg } = useRpc(); const [value, setValue] = useState("");
  const v = Number(value); const ok = value !== "" && Number.isInteger(v) && v > 0;
  const edit = async (args: Record<string, unknown>) => { const r = await run("pet_edit", { p_id: pet.id, ...args }); if (r.ok) setValue(""); };
  const species = pet.creatures?.name;
  return (
    <li className="space-y-1 rounded-md border border-ink-600 p-2">
      <div className="flex items-center justify-between gap-2">
        <span><b className="font-display">{pet.name}</b>{species && species !== pet.name && <span className="ml-2 text-xs text-parch-500">{species}</span>}
          {pet.hp_current === 0 && <span className="badge ml-2 border-wine-400">abatido</span>}</span>
        {gm && (
          <span className="flex gap-1">
            <button className="btn btn-sm" aria-label={`Renomear ${pet.name}`} title="Renomear" disabled={busy}
              onClick={() => { const n = window.prompt("Nome do pet", pet.name)?.trim(); if (n) void edit({ p_name: n }); }}>✎</button>
            <button className="btn btn-sm btn-danger" aria-label={`Remover ${pet.name}`} title="Remover" disabled={busy}
              onClick={() => { if (window.confirm(`Remover ${pet.name} desta ficha?`)) void run("pet_remove", { p_id: pet.id }); }}>✕</button>
          </span>
        )}
      </div>
      <Bar label="Vida" current={pet.hp_current} max={pet.hp_max} tone="hp" />
      {pet.creatures?.peculiarity && <p className="text-xs text-parch-500">{pet.creatures.peculiarity}</p>}
      {gm && (
        <div className="flex flex-wrap items-center gap-1">
          <input aria-label={`Valor para ${pet.name}`} className="input w-16 !py-1" inputMode="numeric" placeholder="0" value={value}
            onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && ok && !busy) void edit({ p_delta: -v }); }} />
          <button className="btn btn-sm btn-danger" disabled={busy || !ok} onClick={() => edit({ p_delta: -v })}>Dano</button>
          <button className="btn btn-sm" disabled={busy || !ok} onClick={() => edit({ p_delta: v })}>Cura</button>
          <button className="btn btn-sm" disabled={busy || !ok} title="Definir a Vida máxima" onClick={() => edit({ p_hp_max: v })}>Vida máx.</button>
        </div>
      )}
      <Msg m={msg} />
    </li>
  );
}
