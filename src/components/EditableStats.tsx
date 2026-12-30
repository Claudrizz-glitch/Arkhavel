"use client";
import { useState, type ReactNode } from "react";
import { Msg, newKey, useRpc } from "./client";
import type { Sheet } from "@/lib/types";

const REASON = "Edição direta na ficha";

/** Valor que o Mestre edita no próprio lugar: clique, digite, Enter salva, Esc cancela. Para os demais, só o texto. */
function Inline({ display, initial, editable, label, onCommit, numeric = true, width = "w-20" }: {
  display: ReactNode; initial: string; editable: boolean; label: string; onCommit: (raw: string) => Promise<boolean>; numeric?: boolean; width?: string;
}) {
  const [editing, setEditing] = useState(false); const [v, setV] = useState(initial); const [saving, setSaving] = useState(false);
  if (!editable) return <>{display}</>;
  if (!editing) return (
    <button type="button" title="Clique para editar" aria-label={`Editar ${label}`} onClick={() => { setV(initial); setEditing(true); }}
      className="group inline-flex items-center gap-1 rounded px-1 text-left hover:bg-ink-700">{display}<span className="text-xs text-parch-500 group-hover:text-gold-300">✎</span></button>
  );
  async function save() { setSaving(true); const ok = await onCommit(v); setSaving(false); if (ok) setEditing(false); }
  return (
    <span className="inline-flex items-center gap-1">
      <input autoFocus aria-label={label} className={`input !py-0.5 ${width}`} inputMode={numeric ? "numeric" : undefined} value={v} onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void save(); } if (e.key === "Escape") setEditing(false); }} />
      <button type="button" className="btn btn-sm" disabled={saving} onClick={() => void save()} aria-label="Salvar">✓</button>
      <button type="button" className="btn btn-sm" onClick={() => setEditing(false)} aria-label="Cancelar">✕</button>
    </span>
  );
}

function parse(raw: string, min: number, max: number, what: string, setMsg: (m: { kind: "erro"; text: string }) => void): number | null {
  const n = Number(raw.trim());
  if (raw.trim() === "" || !Number.isInteger(n) || n < min || n > max) { setMsg({ kind: "erro", text: `${what}: informe um inteiro de ${min} a ${max}.` }); return null; }
  return n;
}

/** Valor atual de Vida ou Mana, editável pelo Mestre no próprio lugar. */
export function EditableResource({ sheet, which, gm }: { sheet: Sheet; which: "hp" | "mana"; gm: boolean }) {
  const { run, msg, setMsg } = useRpc();
  const current = which === "hp" ? sheet.hp_current : sheet.mana_current; const max = which === "hp" ? sheet.max_hp : sheet.max_mana;
  const label = which === "hp" ? "Vida" : "Mana";
  if (current === null || max === null) return <>—</>;
  return (
    <span>
      <Inline editable={gm} label={label} initial={String(current)} display={current}
        onCommit={async (raw) => { const n = parse(raw, 0, max, label, setMsg); if (n === null) return false;
          return (await run("set_resources", which === "hp" ? { p_character: sheet.id, p_hp: n, p_reason: REASON } : { p_character: sheet.id, p_mana: n, p_reason: REASON }, `${label} atualizada.`)).ok; }} />
      <Msg m={msg} />
    </span>
  );
}

export function EditableSanity({ sheet, gm }: { sheet: Sheet; gm: boolean }) {
  const { run, msg, setMsg } = useRpc();
  return (
    <span>
      <Inline editable={gm} label="Sanidade" initial={String(sheet.sanity_current)} display={<span className="tabular-nums">{sheet.sanity_current} / 30</span>}
        onCommit={async (raw) => { const n = parse(raw, 0, 30, "Sanidade", setMsg); if (n === null) return false;
          return (await run("set_resources", { p_character: sheet.id, p_sanity: n, p_reason: REASON }, "Sanidade atualizada.")).ok; }} />
      <Msg m={msg} />
    </span>
  );
}

export function EditableLevel({ sheet, gm }: { sheet: Sheet; gm: boolean }) {
  const { run, msg, setMsg } = useRpc();
  return (
    <span>
      <Inline editable={gm} label="Nível" initial={String(sheet.level)} width="w-16" display={<span className="font-semibold">{sheet.level === 0 ? "0 (especial)" : sheet.level}</span>}
        onCommit={async (raw) => { const n = parse(raw, 0, 21, "Nível", setMsg); if (n === null) return false;
          if (!window.confirm(`Mudar o nível de ${sheet.level} para ${n}? Vida e Mana atuais não são restauradas, só limitadas ao novo máximo.`)) return false;
          return (await run("set_level", { p_char: sheet.id, p_level: n, p_expected_version: sheet.version, p_reset_resources: false }, "Nível atualizado.")).ok; }} />
      <Msg m={msg} />
    </span>
  );
}

export function EditableXp({ sheet, gm, needed }: { sheet: Sheet; gm: boolean; needed: number | null }) {
  const { run, busy, msg, setMsg } = useRpc();
  const [add, setAdd] = useState("");
  // somar (diferente de corrigir no ✎) passa pela regra de evolução: o nível sobe sozinho
  async function grant() {
    const n = parse(add, 1, 1_000_000, "XP", setMsg); if (n === null) return;
    const r = await run("add_xp", { p_char: sheet.id, p_amount: n, p_source: "Concessão do Mestre", p_key: newKey() });
    if (r.ok) { setAdd(""); setMsg({ kind: "ok", text: r.data.level_up ? `Subiu para o nível ${r.data.level}!` : `+${n} XP.` }); }
  }
  return (
    <span>
      <Inline editable={gm} label="XP" initial={String(sheet.xp)} display={<span className="tabular-nums">{needed === null ? sheet.xp : `${sheet.xp} / ${needed}`}</span>}
        onCommit={async (raw) => { const n = parse(raw, 0, 1_000_000, "XP", setMsg); if (n === null) return false;
          return (await run("set_xp", { p_char: sheet.id, p_xp: n, p_reason: REASON }, "XP atualizado.")).ok; }} />
      {gm && (
        <span className="mt-1 flex items-center gap-1 text-sm font-normal">
          <input aria-label="XP a somar" className="input !w-20 !py-0.5" inputMode="numeric" placeholder="+ XP" value={add} onChange={(e) => setAdd(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && add && !busy) void grant(); }} />
          <button type="button" className="btn btn-sm" disabled={busy || add === ""} onClick={() => void grant()}>Somar</button>
        </span>
      )}
      <span className="block text-sm font-normal"><Msg m={msg} /></span>
    </span>
  );
}

type TextField = "name" | "title_line" | "reach_m";
const LABEL: Record<TextField, string> = { name: "Nome", title_line: "Epíteto", reach_m: "Alcance padrão" };
/** Nome, epíteto, alcance e condições: texto normal para o jogador, editável no lugar para o Mestre. */
export function EditableField({ sheet, field, gm, empty = "—", suffix = "" }: { sheet: Sheet; field: TextField; gm: boolean; empty?: string; suffix?: string }) {
  const { run, msg, setMsg } = useRpc();
  const raw = String(sheet[field] ?? "");
  return (
    <span>
      <Inline editable={gm} label={LABEL[field]} initial={raw} numeric={field === "reach_m"} width={field === "reach_m" ? "w-20" : "w-72 max-w-full"}
        display={raw ? <>{raw}{suffix}</> : <span className="text-parch-500">{empty}</span>}
        onCommit={async (v) => {
          let value: string | number = v.trim();
          if (field === "reach_m") { const n = Number(value); if (value === "" || !Number.isFinite(n) || n < 0) { setMsg({ kind: "erro", text: "Alcance: informe um número maior ou igual a zero." }); return false; } value = n; }
          if (field === "name" && value === "") { setMsg({ kind: "erro", text: "O nome não pode ficar vazio." }); return false; }
          return (await run("gm_edit_sheet", { p_char: sheet.id, p_fields: { [field]: value } }, `${LABEL[field]} atualizado.`)).ok; }} />
      <Msg m={msg} />
    </span>
  );
}
