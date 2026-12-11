"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { friendly } from "@/lib/errors";
import { refreshPublicContent } from "@/app/actions/revalidate";
import { TAG_COLORS, type TagDef } from "@/lib/tags";
import { Modal } from "./Modal";
import { useEditing } from "./master";

/** `builtin` é a chave que o código usa para encaixar os cards nas seções que já existiam; `dbTitle` é o título gravado hoje. */
type Row = { title: string; parent: string; color: string; builtin: string | null; dbTitle: string | null };
type Used = { tags: { title: string; color: string }[] | null };
const keyOf = (r: Row) => r.builtin ?? r.title;

/** Mestre: monta a barra de filtros “Mostrar”. Tag principal (sem “fica dentro de”) cria uma seção na página, na ordem da lista;
 *  subtag só entra no filtro, dentro do grupo. Mexe só na barra: as tags dos cards não mudam. */
export function TagManager({ scope, builtins }: { scope: "itens" | "feiticos" | "bestiario" | "bencaos"; builtins: [string, string, string?][] }) {
  const editing = useEditing(); const router = useRouter();
  const [rows, setRows] = useState<Row[] | null>(null); const [hidden, setHidden] = useState<Row[]>([]);
  const [pick, setPick] = useState(""); const [fresh, setFresh] = useState("");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  if (!editing) return null;
  async function load() {
    const sb = createClient(); setErr(null);
    const [{ data: defs, error: e1 }, { data: used, error: e2 }] = await Promise.all([
      sb.from("tag_defs").select("*").eq("scope", scope).order("sort_order").order("title"),
      sb.from({ itens: "items", feiticos: "spells", bestiario: "creatures", bencaos: "blessings" }[scope]).select("tags").is("campaign_id", null),
    ]);
    if (e1 || e2) { setRows([]); return setErr(friendly((e1 ?? e2)!.message)); }
    const inUse = ((used ?? []) as Used[]).flatMap((r) => r.tags ?? []);
    const list = (defs ?? []) as TagDef[]; const has = new Set(list.map((d) => d.title));
    const mk = (d: TagDef): Row => ({ title: d.title, parent: d.parent ?? "", color: d.color, builtin: d.builtin ?? null, dbTitle: d.title });
    const bar = list.filter((d) => d.in_filter && (!d.builtin || builtins.some(([k]) => k === d.builtin))).map(mk);
    const loose = builtins.filter(([k]) => !list.some((d) => d.builtin === k)).map(([k, l, p]): Row => ({ title: l, parent: p ?? "", color: "gold", builtin: k, dbTitle: null }));
    const off = list.filter((d) => !bar.some((b) => b.title === d.title)).map(mk);
    const extra = Array.from(new Set(inUse.map((t) => t.title))).filter((t) => !has.has(t)).map((t): Row => ({ title: t, parent: "", color: inUse.find((x) => x.title === t)?.color ?? "gray", builtin: null, dbTitle: null }));
    setRows([...bar, ...loose]); setHidden([...off, ...extra]); setPick(""); setFresh("");
  }
  const set = (i: number, p: Partial<Row>) => setRows((r) => r!.map((x, j) => (j === i ? { ...x, ...p } : x)));
  function move(i: number, d: number) { const j = i + d; if (j < 0 || j >= rows!.length) return; const r = [...rows!]; [r[i], r[j]] = [r[j], r[i]]; setRows(r); }
  function add() {
    const title = (fresh.trim() || pick).trim(); if (!title) return;
    const all = [...rows!, ...hidden];
    if (rows!.some((r) => r.title === title)) return setErr(`“${title}” já está na barra.`);
    const old = hidden.find((h) => h.title === title);
    if (!old && all.some((r) => r.title === title)) return setErr(`Já existe uma tag chamada “${title}”.`);
    setRows([...rows!, old ?? { title, parent: "", color: "gold", builtin: null, dbTitle: null }]); setHidden(hidden.filter((h) => h.title !== title)); setPick(""); setFresh(""); setErr(null);
  }
  function remove(i: number) { const r = rows![i]; setHidden([...hidden, { ...r, parent: "" }]); setRows(rows!.filter((_, j) => j !== i).map((x) => (x.parent === keyOf(r) ? { ...x, parent: "" } : x))); }
  async function save() {
    if (!rows) return;
    const titles = rows.map((r) => r.title.trim()); const keys = new Map(rows.map((r) => [keyOf(r), r]));
    if (titles.some((t) => !t)) return setErr("Toda tag precisa de título.");
    if (new Set([...titles, ...hidden.map((h) => h.title)]).size !== titles.length + hidden.length) return setErr("Há duas tags com o mesmo título.");
    for (const r of rows) {
      const up = r.parent ? keys.get(r.parent) : null;
      if (r.parent && !up) return setErr(`O grupo de “${r.title}” não está mais na barra.`);
      if (up?.parent) return setErr(`“${up.title}” já está dentro de outro botão: use só um nível de subtags.`);
    }
    setBusy(true); setErr(null); const sb = createClient();
    for (const r of rows) {
      if (r.builtin && r.dbTitle && r.dbTitle !== r.title.trim()) {
        const { error } = await sb.from("tag_defs").update({ title: r.title.trim() }).eq("scope", scope).eq("builtin", r.builtin);
        if (error) { setBusy(false); return setErr(friendly(error.message)); }
      }
    }
    const payload = [...rows.map((r) => ({ ...r, title: r.title.trim(), in_filter: true })), ...hidden.map((r) => ({ ...r, parent: "", in_filter: false }))]
      .map((r, i) => ({ scope, title: r.title, parent: r.parent || null, in_filter: r.in_filter, color: r.color, sort_order: i, builtin: r.builtin }));
    const { error } = await sb.from("tag_defs").upsert(payload, { onConflict: "scope,title" });
    setBusy(false);
    if (error) return setErr(friendly(error.message));
    await refreshPublicContent(); router.refresh(); setRows(null);
  }
  return (
    <>
      <button type="button" className="btn btn-sm mb-4" onClick={load}>🏷 Barra de filtros</button>
      {rows && (
        <Modal title="Barra de filtros" onClose={() => { setRows(null); setErr(null); }}>
          <div className="space-y-3 text-sm">
            <ul className="list-disc space-y-1 pl-5 text-xs text-parch-500">
              <li><b className="text-gold-300">Tag principal</b> (sem “fica dentro de”): vira uma seção da página, na ordem desta lista; os cards com essa tag passam para ela. Uma tag nova entra no fim, como a última seção.</li>
              <li><b className="text-gold-300">Subtag</b> (“fica dentro de” um grupo): só entra no filtro e aparece quando o grupo está marcado. Não cria seção.</li>
              <li>Use ↑ ↓ para reordenar. Remover da barra tira só o botão: a tag continua nos cards.</li>
            </ul>
            {rows.map((r, i) => (
              <div key={keyOf(r)} className="grid items-center gap-2 sm:grid-cols-[4rem_1fr_10rem_6.5rem_auto]">
                <span className="flex gap-1"><button type="button" className="btn btn-sm" aria-label={`Subir ${r.title}`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button><button type="button" className="btn btn-sm" aria-label={`Descer ${r.title}`} disabled={i === rows.length - 1} onClick={() => move(i, 1)}>↓</button></span>
                {r.builtin ? <input className="input" aria-label={`Nome de ${r.title}`} value={r.title} onChange={(e) => set(i, { title: e.target.value })} /> : <span className="px-1 font-semibold">{r.title}</span>}
                <select className="input" aria-label={`Fica dentro de, para ${r.title}`} value={r.parent} onChange={(e) => set(i, { parent: e.target.value })}>
                  <option value="">— principal (seção) —</option>
                  {rows.filter((x) => keyOf(x) !== keyOf(r) && !x.parent).map((x) => <option key={keyOf(x)} value={keyOf(x)}>{x.title}</option>)}
                </select>
                <select className="input" aria-label={`Cor de ${r.title}`} value={r.color} onChange={(e) => set(i, { color: e.target.value })}>{Object.entries(TAG_COLORS).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}</select>
                <button type="button" className="btn btn-sm btn-danger" onClick={() => remove(i)}>Remover da barra</button>
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-2 border-t border-ink-600 pt-3">
              <select className="input !w-auto" aria-label="Tag que já existe nos cards" value={pick} onChange={(e) => { setPick(e.target.value); setFresh(""); }}>
                <option value="">Tag dos cards…</option>
                {hidden.map((h) => <option key={h.title} value={h.title}>{h.title}</option>)}
              </select>
              <span className="text-xs text-parch-500">ou</span>
              <input className="input !w-auto" placeholder="Título de uma tag nova" aria-label="Título de uma tag nova" value={fresh} onChange={(e) => { setFresh(e.target.value); setPick(""); }} />
              <button type="button" className="btn btn-sm" onClick={add}>+ Adicionar à barra</button>
            </div>
            {err && <p role="alert" className="text-sm text-red-400">{err}</p>}
            <div><button type="button" className="btn btn-primary" disabled={busy} onClick={save}>Salvar</button></div>
          </div>
        </Modal>
      )}
    </>
  );
}
