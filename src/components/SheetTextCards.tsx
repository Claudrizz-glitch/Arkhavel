"use client";
import { useState } from "react";
import { Msg, useRpc } from "./client";
import { Markdown } from "./Markdown";
import { Collapsible } from "./Collapsible";
import type { Sheet } from "@/lib/types";

type Field = "description" | "inventory_text" | "narrative_notes";
const META: Record<Field, { title: string; empty: string; hint: string }> = {
  description: { title: "Descrição", empty: "Sem descrição.", hint: "Aparência, personalidade, história." },
  inventory_text: { title: "Inventário (mochila livre)", empty: "Mochila vazia.", hint: "Itens comuns e anotações de carga." },
  narrative_notes: { title: "Anotações narrativas", empty: "Sem anotações narrativas.", hint: "Passado, ganchos e anotações da história do personagem (visível para todos)." },
};
const grow = (s: string) => Math.min(30, Math.max(4, s.split("\n").length + Math.ceil(s.length / 90)));

/** Um card por campo de texto da ficha: mostra o texto COMPLETO e edita no próprio card. O Mestre e o dono da ficha editam os três campos; as anotações narrativas são públicas. */
export function SheetTextCard({ sheet, field, canEdit, gm, bare }: { sheet: Sheet; field: Field; canEdit: boolean; gm: boolean; bare?: boolean }) {
  const { run, busy, msg } = useRpc();
  const [editing, setEditing] = useState(false);
  const m = META[field]; const value = (sheet as unknown as Record<string, string>)[field] ?? "";
  async function save(text: string) {
    const r = gm ? await run("gm_edit_sheet", { p_char: sheet.id, p_fields: { [field]: text } }, "Salvo.")
      : await run("update_my_sheet", { p_char: sheet.id, ...(field === "description" ? { p_description: text } : field === "inventory_text" ? { p_inventory_text: text } : { p_narrative_notes: text }) }, "Salvo.");
    if (r.ok) setEditing(false);
  }
  return (
    <section className={bare ? "border-t border-ink-700 pt-3" : "card"}>
      <h2 className={bare ? "mb-2 text-lg text-gold-300" : "card-title"}>{m.title}</h2>
      {field === "inventory_text" && <BackpackWeight sheet={sheet} gm={gm} />}
      {editing ? (
        <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); void save(String(new FormData(e.currentTarget).get("t") ?? "")); }}>
          <textarea name="t" className="input" rows={grow(value)} defaultValue={value} aria-label={m.title} autoFocus />
          <p className="text-xs text-parch-500">{m.hint} Aceita **negrito**, - listas e imagens numa linha própria: ![legenda](/img/…).</p>
          <div className="flex gap-2"><button className="btn btn-primary" disabled={busy}>Salvar</button><button type="button" className="btn" onClick={() => setEditing(false)}>Cancelar</button></div>
        </form>
      ) : (
        <div className="space-y-2">
          {value ? <Collapsible><div className="text-sm text-parch-100/90"><Markdown source={value} /></div></Collapsible> : <p className="text-sm text-parch-500">{m.empty}</p>}
          {canEdit && <button className="btn btn-sm" onClick={() => setEditing(true)}>{value ? "Editar" : "Escrever"}</button>}
        </div>
      )}
      <Msg m={msg} />
    </section>
  );
}

/** Peso da mochila livre: só o Mestre digita; soma na carga de Itens e equipamentos. */
function BackpackWeight({ sheet, gm }: { sheet: Sheet; gm: boolean }) {
  const { run, busy, msg } = useRpc();
  const kg = Number(sheet.backpack_kg ?? 0);
  if (!gm) return <p className="mb-2 text-sm">Peso da mochila: <b className="text-gold-300">{String(kg).replace(".", ",")} kg</b></p>;
  return (
    <form className="mb-2 flex flex-wrap items-end gap-2" onSubmit={(e) => {
      e.preventDefault();
      const v = Number(String(new FormData(e.currentTarget).get("kg") || "0").replace(",", "."));
      if (Number.isFinite(v) && v >= 0) void run("gm_edit_sheet", { p_char: sheet.id, p_fields: { backpack_kg: v } }, "Peso salvo.");
    }}>
      <label className="text-sm">Peso da mochila (kg)
        <input key={kg} name="kg" className="input ml-2 w-24" inputMode="decimal" defaultValue={String(kg).replace(".", ",")} />
      </label>
      <button className="btn btn-sm" disabled={busy}>Salvar peso</button>
      <Msg m={msg} />
    </form>
  );
}
