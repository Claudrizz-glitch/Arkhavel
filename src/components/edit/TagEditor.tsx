"use client";
import { TAG_COLORS, TAG_PRESETS, tagClass, type Tag } from "@/lib/tags";

/** Cria, edita e remove tags (título, cor e texto). A barra de cima cria as tags padrão com um clique. */
export function TagEditor({ kind, value, onChange }: { kind: string; value: Tag[]; onChange: (v: Tag[]) => void }) {
  const set = (i: number, patch: Partial<Tag>) => onChange(value.map((t, j) => (j === i ? { ...t, ...patch } : t)));
  const presets = TAG_PRESETS[kind] ?? [];
  return (
    <fieldset className="space-y-2 rounded-md border border-ink-600 p-3">
      <legend className="px-1 text-sm text-gold-300">Tags</legend>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-parch-500">Criar rápido:</span>
        {presets.map((p) => <button key={p.title} type="button" className={`badge cursor-pointer ${tagClass(p.color)} hover:bg-gold-600/20`} onClick={() => onChange([...value, { title: p.title, color: p.color, text: "" }])}>+ {p.title}</button>)}
        <button type="button" className="badge cursor-pointer border-gold-400 text-gold-300 hover:bg-gold-600/20" onClick={() => onChange([...value, { title: "", color: "gray", text: "" }])}>+ Tag livre</button>
      </div>
      {value.map((t, i) => (
        <div key={i} className="grid gap-2 sm:grid-cols-[10rem_8rem_1fr_auto]">
          <input className="input" placeholder="Título" aria-label={`Título da tag ${i + 1}`} value={t.title} onChange={(e) => set(i, { title: e.target.value })} />
          <select className="input" aria-label={`Cor da tag ${i + 1}`} value={t.color} onChange={(e) => set(i, { color: e.target.value })}>
            {Object.entries(TAG_COLORS).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
          </select>
          <input className="input" placeholder="Texto (opcional)" aria-label={`Texto da tag ${i + 1}`} value={t.text} onChange={(e) => set(i, { text: e.target.value })} />
          <button type="button" className="btn btn-sm btn-danger self-start" onClick={() => onChange(value.filter((_, j) => j !== i))}>Remover</button>
        </div>
      ))}
      {value.length === 0 && <p className="text-xs text-parch-500">Nenhuma tag. Use os botões acima para criar.</p>}
    </fieldset>
  );
}
