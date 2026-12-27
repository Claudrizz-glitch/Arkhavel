"use client";
import { useMemo, useState, type ReactNode } from "react";
import { Masonry } from "./Masonry";
import { StickyBar } from "./StickyBar";

/** Opção com tag pai opcional: a subtag só aparece (e só filtra) quando a tag maior está marcada. */
export type FilterOption = [value: string, label: string, parent?: string];
export type FilterGroup = { key: string; label: string; options: FilterOption[] };
export type FilterEntry = { id: string; text: string; facets?: Record<string, string | string[]>; section?: string; node: ReactNode };

/** Uma entrada aparece se alguma tag maior dela está marcada e, havendo subtags dela nessa tag, alguma subtag também está.
 *  Tag maior com chave "dim:" é uma dimensão (ex.: região): não mostra nem esconde por si, só filtra pelas subtags quando está marcada. */
const isDim = (v?: string) => !!v?.startsWith("dim:");
function visibleIn(g: FilterGroup, e: FilterEntry, off: Record<string, string[]>) {
  const raw = e.facets?.[g.key]; if (raw === undefined) return true;
  const values = [raw].flat(); const parentOf = new Map(g.options.map(([v, , p]) => [v, p]));
  const on = (v: string) => !off[g.key]?.includes(v);
  const main = values.filter((v) => !isDim(v) && !isDim(parentOf.get(v)));
  const okMain = main.some((v) => !parentOf.get(v) && on(v) && (() => { const kids = main.filter((x) => parentOf.get(x) === v); return kids.length === 0 || kids.some(on); })());
  const okDim = g.options.filter(([v, , p]) => isDim(v) && !p).every(([d]) => { const kids = values.filter((x) => parentOf.get(x) === d); return !on(d) || kids.length === 0 || kids.some(on); });
  return okMain && okDim;
}

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Lista filtrada no próprio navegador (sem recarregar a página). Todos os filtros começam marcados;
 *  o jogador vai desmarcando o que não quer ver. */
export function FilterList({ entries, groups = [], sections, placeholder, empty, gridClass = "", masonry, pinned, countLabel, sectionCount, header, bar }: {
  entries: FilterEntry[]; groups?: FilterGroup[]; sections?: { key: string; title: ReactNode }[];
  placeholder: string; empty: string; gridClass?: string; masonry?: 2 | 3;
  /** Bloco antes da lista (ex.: biomas): cada item só aparece com todas as suas tags marcadas; sem itens, o bloco some. */
  pinned?: { title: string; entries: FilterEntry[] }; countLabel?: string; sectionCount?: boolean; header?: ReactNode; bar?: ReactNode;
}) {
  const [q, setQ] = useState("");
  const [off, setOff] = useState<Record<string, string[]>>({});
  const index = useMemo(() => entries.map((e) => ({ e, t: norm(e.text) })), [entries]);
  const term = norm(q.trim());
  const list = index.filter(({ e, t }) => (!term || t.includes(term)) &&
    groups.every((g) => visibleIn(g, e, off))).map(({ e }) => e);
  const top = (pinned?.entries ?? []).filter((e) => groups.every((g) => [e.facets?.[g.key] ?? []].flat().every((v) => !off[g.key]?.includes(v))));
  const toggle = (k: string, v: string) => setOff((s) => { const cur = s[k] ?? []; return { ...s, [k]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] }; });
  const grid = (items: FilterEntry[]) => masonry
    ? <Masonry maxCols={masonry} items={items.map((e) => ({ key: e.id, node: e.node }))} />
    : <div className={gridClass}>{items.map((e) => <div key={e.id} className="min-w-0">{e.node}</div>)}</div>;
  return (
    <>
      {header}
      <StickyBar>
      <input className="input mb-2" type="search" value={q} onChange={(ev) => setQ(ev.target.value)} placeholder={placeholder} aria-label="Pesquisar" />
      {groups.length > 0 && (
        <div className="space-y-2 pb-1 text-sm">
          {groups.map((g) => {
            const tops = g.options.filter(([, , p]) => !p);
            const row = (label: string, opts: FilterOption[], all: boolean, setAll: () => void, nested = false) => (
              <div key={label} role="group" aria-label={label} className={`flex flex-wrap items-center gap-2 ${nested ? "ml-6" : ""}`}>
                <span className="text-parch-500">{nested ? "↳ " : ""}{label}:</span>
                {opts.map(([v, l]) => {
                  const on = !off[g.key]?.includes(v);
                  return <button key={v} type="button" aria-pressed={on} onClick={() => toggle(g.key, v)}
                    className={`badge cursor-pointer transition-colors ${on ? "border-gold-400 bg-gold-600/20 text-gold-300" : "border-ink-600 text-parch-500 opacity-60 hover:opacity-100"}`}>{on ? "✓ " : ""}{l}</button>;
                })}
                <button type="button" className="text-xs text-parch-500 underline hover:text-gold-300" onClick={setAll}>{all ? "desmarcar todos" : "marcar todos"}</button>
              </div>
            );
            const setGroup = (opts: FilterOption[], turnOff: boolean) => setOff((s) => { const vs = opts.map(([v]) => v); const cur = s[g.key] ?? []; return { ...s, [g.key]: turnOff ? Array.from(new Set([...cur, ...vs])) : cur.filter((x) => !vs.includes(x)) }; });
            return (
              <div key={g.key} className="space-y-2">
                {row(g.label, tops, tops.every(([v]) => !off[g.key]?.includes(v)), () => setGroup(tops, tops.every(([v]) => !off[g.key]?.includes(v))))}
                {tops.map(([pv, pl]) => {
                  const kids = g.options.filter(([, , p]) => p === pv);
                  if (!kids.length || off[g.key]?.includes(pv)) return null;
                  return row(pl, kids, kids.every(([v]) => !off[g.key]?.includes(v)), () => setGroup(kids, kids.every(([v]) => !off[g.key]?.includes(v))), true);
                })}
              </div>
            );
          })}
        </div>
      )}
      {bar}
      </StickyBar>
      {pinned && top.length > 0 && (
        <section className="mb-8"><h2 className="mb-2 text-2xl">{pinned.title}</h2>
          <div className="space-y-2">{top.map((e) => <div key={e.id} className="min-w-0">{e.node}</div>)}</div></section>
      )}
      {countLabel && <h2 className="mb-2 text-2xl">{countLabel} ({list.length})</h2>}
      {list.length === 0 ? <p className="rounded-md border border-dashed border-ink-600 p-6 text-center text-sm text-parch-500">{empty}</p>
        : !sections ? grid(list)
        : sections.map((s) => { const items = list.filter((e) => e.section === s.key); return items.length === 0 ? null : (
          <section key={s.key} className="mb-8"><h2 className="mb-3 text-2xl">{s.title}{sectionCount ? ` (${items.length})` : ""}</h2>{grid(items)}</section>); })}
    </>
  );
}
