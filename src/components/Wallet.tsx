"use client";
import { useState } from "react";
import { Msg, useRpc } from "./client";
import { formatMoney, MONEY_UNITS, type Money } from "@/lib/money";

/** Uma linha de caixa. Só o Mestre edita; sem dinheiro, o jogador não vê nada. */
export function Wallet({ campaignId, characterId, label, money, gm, showEmpty = false }: { campaignId: string; characterId?: string; label: string; money?: Money; gm: boolean; showEmpty?: boolean }) {
  const [editing, setEditing] = useState(false);
  const { run, busy, msg } = useRpc();
  const text = formatMoney(money);
  if (!gm && !text && !showEmpty) return null;
  return (
    <div className="text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>{label}: {text ? <b className="text-gold-300">{text}</b> : <span className="text-parch-500">vazio</span>}</span>
        {gm && !editing && <button className="btn btn-sm" onClick={() => setEditing(true)} aria-label={`Editar ${label}`}>✎</button>}
      </div>
      {editing && (
        <form className="mt-2 flex flex-wrap items-end gap-2" onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const p = Object.fromEntries(MONEY_UNITS.map((u) => [u.key, Math.max(0, Math.trunc(Number(f.get(u.key) || 0)))]));
          const r = await run("money_set", { p_campaign: campaignId, p_character: characterId ?? null, p_money: p });
          if (r.ok) setEditing(false);
        }}>
          {MONEY_UNITS.map((u) => (
            <label key={u.key} className="text-xs">{u.label}
              <input name={u.key} type="number" min={0} step={1} className="input mt-1 w-24" defaultValue={money?.[u.key] ?? 0} />
            </label>))}
          <button className="btn btn-sm btn-primary" disabled={busy}>Salvar</button>
          <button type="button" className="btn btn-sm" onClick={() => setEditing(false)}>Cancelar</button>
        </form>
      )}
      <Msg m={msg} />
    </div>
  );
}
