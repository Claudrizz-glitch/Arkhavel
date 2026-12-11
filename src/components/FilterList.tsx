"use client";
import { useMemo, useState, type ReactNode } from "react";
import { Masonry } from "./Masonry";

export type FilterGroup = { key: string; label: string; options: [string, string][] };
export type FilterEntry = { id: string; text: string; facets?: Record<string, string | string[]>; section?: string; /** valores usados para ordenar (vazio vai para o fim) */ sort?: Record<string, number | string | null>; node: ReactNode };
/** Ordenações oferecidas: cada uma gera “crescente” e “decrescente”. */
export type SortDef = { key: string; label: string };

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Lista filtrada no próprio navegador (sem recarregar a página). Todos os filtros começam marcados;
 *  o jogador vai desmarcando o que não quer ver. */
export function FilterList({ entries, groups = [], sorts = [], sections, placeholder, empty, gridClass = "", masonry, intro, countLabel }: {
  entries: FilterEntry[]; groups?: FilterGroup[]; sorts?: SortDef[]; sections?: { key: string; title: ReactNode }[];
  placeholder: string; empty: string; gridClass?: string; masonry?: 2 | 3; intro?: ReactNode; countLabel?: string;
}) {
  const [q, setQ] = useState("");
  const [off, setOff] = useState<Record<string, string[]>>({});
  const [order, setOrder] = useState("");
  const index = useMemo(() => entries.map((e) => ({ e, t: norm(e.text) })), [entries]);
  const term = norm(q.trim());
  const filtered = index.filter(({ e, t }) => (!term || t.includes(term)) &&
    groups.every((g) => { const v = e.facets?.[g.key]; return v === undefined || [v].flat().some((x) => !off[g.key]?.includes(x)); })).map(({ e }) => e);
  const list = useMemo(() => {
    if (!order) return filtered;
    const [key, dir] = order.split(":"); const sign = dir === "desc" ? -1 : 1;
    // quem não tem o valor vai sempre para o fim; empates mantêm a ordem original
    return filtered.map((e, i) => ({ e, i, v: e.sort?.[key] ?? null })).sort((a, b) => {
      if (a.v === null && b.v === null) return a.i - b.i; if (a.v === null) return 1; if (b.v === null) return -1;
      const c = typeof a.v === "number" && typeof b.v === "number" ? a.v - b.v : String(a.v).localeCompare(String(b.v), "pt-BR");
      return c * sign || a.i - b.i;
    }).map(({ e }) => e);
  }, [filtered, order]);
  const pristine = !term && Object.values(off).every((v) => v.length === 0);
  const toggle = (k: string, v: string) => setOff((s) => { const cur = s[k] ?? []; return { ...s, [k]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] }; });
  const grid = (items: FilterEntry[]) => masonry
    ? <Masonry maxCols={masonry} items={items.map((e) => ({ key: e.id, node: e.node }))} />
    : <div className={gridClass}>{items.map((e) => <div key={e.id} className="min-w-0">{e.node}</div>)}</div>;
  return (
    <>
      <input className="input mb-4" type="search" value={q} onChange={(ev) => setQ(ev.target.value)} placeholder={placeholder} aria-label="Pesquisar" />
      {groups.length > 0 && (
        <div className="mb-4 space-y-2 text-sm">
          {groups.map((g) => {
            const allOn = !(off[g.key]?.length);
            return (
              <div key={g.key} role="group" aria-label={g.label} className="flex flex-wrap items-center gap-2">
                <span className="text-parch-500">{g.label}:</span>
                {g.options.map(([v, l]) => {
                  const on = !off[g.key]?.includes(v);
                  return <button key={v} type="button" aria-pressed={on} onClick={() => toggle(g.key, v)}
                    className={`badge cursor-pointer transition-colors ${on ? "border-gold-400 bg-gold-600/20 text-gold-300" : "border-ink-600 text-parch-500 opacity-60 hover:opacity-100"}`}>{on ? "✓ " : ""}{l}</button>;
                })}
                <button type="button" className="text-xs text-parch-500 underline hover:text-gold-300"
                  onClick={() => setOff((s) => ({ ...s, [g.key]: allOn ? g.options.map(([v]) => v) : [] }))}>{allOn ? "desmarcar todos" : "marcar todos"}</button>
              </div>
            );
          })}
        </div>
      )}
      {sorts.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
          <label htmlFor="ordenar" className="text-parch-500">Ordenar por:</label>
          <select id="ordenar" className="input !w-auto" value={order} onChange={(ev) => setOrder(ev.target.value)}>
            <option value="">Padrão</option>
            {sorts.flatMap((s) => [<option key={`${s.key}:asc`} value={`${s.key}:asc`}>{s.label} (menor → maior)</option>, <option key={`${s.key}:desc`} value={`${s.key}:desc`}>{s.label} (maior → menor)</option>])}
          </select>
        </div>
      )}
      {pristine && intro ? <div>{intro}</div> : null}
      {countLabel && <h2 className="mb-2 text-2xl">{countLabel} ({list.length})</h2>}
      {list.length === 0 ? <p className="rounded-md border border-dashed border-ink-600 p-6 text-center text-sm text-parch-500">{empty}</p>
        : !sections ? grid(list)
        : sections.map((s) => { const items = list.filter((e) => e.section === s.key); return items.length === 0 ? null : (
          <section key={s.key} className="mb-8"><h2 className="mb-3 text-2xl">{s.title}</h2>{grid(items)}</section>); })}
    </>
  );
}
