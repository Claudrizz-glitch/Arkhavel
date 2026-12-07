"use client";
import { useState } from "react";
import { Msg, useRpc } from "./client";
import { Bar } from "./ui";

// level preenchido = pet profano (segue a tabela do Profano); vazio = animal
export type Pet = { id: string; name: string; level: number | null; hp_current: number; hp_max: number; creatures: { name: string; peculiarity: string; damage?: string; periculosidade: number | null; contract?: string } | null };
export type PetOption = { id: string; name: string; category: "animal" | "profano"; base_hp: number | null; periculosidade: number | null };
const ROMAN = ["", "I", "II", "III", "IV", "V"];

/** Animais e profanos do bestiário anexados à ficha, separados. O jogador só vê; o Mestre ajusta. A regeneração é a da campanha. */
export function Pets({ characterId, pets, options, gm }: { characterId: string; pets: Pet[]; options: PetOption[]; gm: boolean }) {
  const { run, busy, msg } = useRpc();
  const [id, setId] = useState(""); const [name, setName] = useState(""); const [level, setLevel] = useState("1");
  const profano = options.find((o) => o.id === id)?.category === "profano";
  const lv = Number(level); const lvOk = Number.isInteger(lv) && lv >= 1 && lv <= 21;
  const groups = [{ title: "Animais", list: pets.filter((p) => p.level === null) }, { title: "Profanos", list: pets.filter((p) => p.level !== null) }].filter((g) => g.list.length);
  return (
    <div className="space-y-3">
      {pets.length === 0 && <p className="text-sm text-parch-500">Nenhum pet.</p>}
      {groups.map((g) => (
        <section key={g.title} className="space-y-2"><h3 className="font-display text-gold-300">{g.title}</h3>
          <ul className="space-y-2">{g.list.map((p) => <PetRow key={p.id} pet={p} gm={gm} />)}</ul></section>))}
      {gm && (
        <div className="flex flex-wrap items-center gap-1 border-t border-ink-700 pt-3">
          <select aria-label="Animal" className="input w-60 !py-1" value={id} onChange={(e) => setId(e.target.value)}>
            <option value="">Adicionar pet…</option>
            <optgroup label="Animais">{options.filter((o) => o.category === "animal").map((o) => <option key={o.id} value={o.id}>{o.name} — {o.base_hp} de Vida</option>)}</optgroup>
            <optgroup label="Profanos">{options.filter((o) => o.category === "profano").map((o) => <option key={o.id} value={o.id}>{o.name}{o.periculosidade ? ` — periculosidade ${ROMAN[o.periculosidade]}` : ""}</option>)}</optgroup>
          </select>
          <input aria-label="Nome do pet" className="input w-40 !py-1" placeholder="Nome (opcional)" value={name} onChange={(e) => setName(e.target.value)} />
          {profano && <label className="flex items-center gap-1 text-sm">Nível <input className="input w-16 !py-1" inputMode="numeric" value={level} onChange={(e) => setLevel(e.target.value)} /></label>}
          <button className="btn btn-sm" disabled={busy || !id || (profano && !lvOk)}
            onClick={async () => { const r = await run("pet_add", { p_character: characterId, p_creature: id, p_name: name, p_level: profano ? lv : null }); if (r.ok) { setId(""); setName(""); setLevel("1"); } }}>Adicionar</button>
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
  const profano = pet.level !== null; const peri = pet.creatures?.periculosidade;
  return (
    <li className="space-y-1 rounded-md border border-ink-600 p-2">
      <div className="flex items-center justify-between gap-2">
        <span><b className="font-display">{pet.name}</b>{species && species !== pet.name && <span className="ml-2 text-xs text-parch-500">{species}</span>}
          {profano && <span className="badge ml-2 border-wine-400">Nível {pet.level}{peri ? ` · periculosidade ${ROMAN[peri]}` : ""}</span>}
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
      {!profano && pet.creatures?.damage && <p className="text-sm"><b className="text-gold-300">Ataca:</b> {pet.creatures.damage}</p>}
      {!profano && pet.creatures?.peculiarity && <p className="text-xs text-parch-500">{pet.creatures.peculiarity}</p>}
      {gm && profano && pet.creatures?.contract && <p className="whitespace-pre-line text-xs text-parch-500">{pet.creatures.contract}</p>}
      {gm && (
        <div className="flex flex-wrap items-center gap-1">
          <input aria-label={`Valor para ${pet.name}`} className="input w-16 !py-1" inputMode="numeric" placeholder="0" value={value}
            onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && ok && !busy) void edit({ p_delta: -v }); }} />
          <button className="btn btn-sm btn-danger" disabled={busy || !ok} onClick={() => edit({ p_delta: -v })}>Dano</button>
          <button className="btn btn-sm" disabled={busy || !ok} onClick={() => edit({ p_delta: v })}>Cura</button>
          {profano
            ? <button className="btn btn-sm" disabled={busy || !ok || v > 21} title="Definir o nível (a Vida vem da tabela do Profano)" onClick={() => edit({ p_level: v })}>Nível</button>
            : <button className="btn btn-sm" disabled={busy || !ok} title="Definir a Vida máxima" onClick={() => edit({ p_hp_max: v })}>Vida máx.</button>}
        </div>
      )}
      <Msg m={msg} />
    </li>
  );
}
