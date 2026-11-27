"use client";
import type { ExtraField } from "@/lib/types";

export function ExtraFieldsEditor({ value, onChange }: { value: ExtraField[]; onChange: (v: ExtraField[]) => void }) {
  const set = (i: number, patch: Partial<ExtraField>) => onChange(value.map((f, j) => (j === i ? { ...f, ...patch } : f)));
  return (
    <fieldset className="space-y-2 rounded-md border border-ink-600 p-3">
      <legend className="px-1 text-sm text-gold-300">Campos livres</legend>
      {value.map((f, i) => (
        <div key={i} className="grid gap-2 sm:grid-cols-[12rem_1fr_auto]">
          <input className="input" placeholder="Nome do campo" aria-label={`Nome do campo livre ${i + 1}`} value={f.label} onChange={(e) => set(i, { label: e.target.value })} />
          <textarea className="input" rows={2} placeholder="Conteúdo" aria-label={`Conteúdo do campo livre ${i + 1}`} value={f.value} onChange={(e) => set(i, { value: e.target.value })} />
          <button type="button" className="btn btn-sm btn-danger self-start" onClick={() => onChange(value.filter((_, j) => j !== i))}>Remover</button>
        </div>
      ))}
      <button type="button" className="btn btn-sm" onClick={() => onChange([...value, { label: "", value: "" }])}>+ Adicionar campo</button>
    </fieldset>
  );
}
