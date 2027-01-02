"use client";
import { useState, type FormEvent } from "react";
import { Msg, useRpc } from "./client";
import type { LooseItem } from "@/lib/mochila";

const br = (n: number) => String(n).replace(".", ",");

/** Itens escritos à mão na mochila. O peso é digitado pelo Mestre. */
export function LooseItems({ characterId, items, gm, canEdit }: { characterId: string; items: LooseItem[]; gm: boolean; canEdit: boolean }) {
  const { run, busy, msg } = useRpc();
  const [editing, setEditing] = useState<string | null>(null);

  async function save(e: FormEvent<HTMLFormElement>, id: string | null) {
    e.preventDefault();
    const form = e.currentTarget; const f = new FormData(form);
    const kg = Number(String(f.get("kg") ?? "0").replace(",", ".") || 0);
    const r = await run("loose_item", { p_char: characterId, p_op: id ? "set" : "add", p_id: id, p_name: String(f.get("nome") ?? ""),
      p_qty: Number(f.get("qtd")) || 1, p_kg: Number.isFinite(kg) && kg >= 0 ? kg : 0 });
    if (r.ok) { setEditing(null); if (!id) form.reset(); }
  }

  const fields = (i?: LooseItem) => (<>
    <label className="min-w-40 flex-1 text-xs">Item<input name="nome" className="input mt-1" required maxLength={200} defaultValue={i?.nome} /></label>
    <label className="text-xs">Qtd.<input name="qtd" type="number" min={1} className="input mt-1 w-20" defaultValue={i?.qtd ?? 1} /></label>
    {gm && <label className="text-xs">Peso por unidade (kg)<input name="kg" inputMode="decimal" className="input mt-1 w-28" defaultValue={i ? br(i.kg) : ""} placeholder="0" /></label>}
  </>);

  return (
    <div className="space-y-2">
      {items.length > 0 && (
        <ul className="space-y-2">{items.map((i) => (
          <li key={i.id} className="rounded-md border border-ink-600 p-3">
            {editing === i.id ? (
              <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => void save(e, i.id)}>
                {fields(i)}
                <button className="btn btn-sm btn-primary" disabled={busy}>Salvar</button>
                <button type="button" className="btn btn-sm" onClick={() => setEditing(null)}>Cancelar</button>
              </form>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span><b className="text-gold-300">{i.nome}</b> <span className="text-xs text-parch-500">×{i.qtd}{Number(i.kg) ? ` · ${br(Number(i.kg))} kg` : ""}</span></span>
                {canEdit && <span className="flex gap-1">
                  <button className="btn btn-sm" aria-label={`Editar ${i.nome}`} onClick={() => setEditing(i.id)}>✎</button>
                  <button className="btn btn-sm btn-danger" aria-label={`Remover ${i.nome}`} disabled={busy}
                    onClick={() => { if (window.confirm(`Remover “${i.nome}” da mochila?`)) void run("loose_item", { p_char: characterId, p_op: "remove", p_id: i.id }); }}>🗑</button>
                </span>}
              </div>)}
          </li>))}</ul>)}
      {canEdit && (
        <form className="flex flex-wrap items-end gap-2 rounded-md border border-ink-600 p-2" onSubmit={(e) => void save(e, null)}>
          <p className="label w-full">Escrever item solto</p>
          {fields()}
          <button className="btn btn-sm btn-primary" disabled={busy}>Adicionar</button>
        </form>)}
      <Msg m={msg} />
    </div>
  );
}
