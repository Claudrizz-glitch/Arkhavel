"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { friendly } from "@/lib/errors";
import { refreshPublicContent } from "@/app/actions/revalidate";
import { TAG_COLORS, type TagDef } from "@/lib/tags";
import { Modal } from "./Modal";
import { useEditing } from "./master";

type Row = { title: string; parent: string; color: string };
type Used = { tags: { title: string; color: string }[] | null };

/** Mestre: escolhe os botões da barra de filtros “Mostrar”. Mexe só na barra: as tags dos cards não mudam.
 *  `roots` são os grupos fixos da barra (ex.: Equipamentos): um botão pode ficar dentro deles ou de outro botão. */
export function TagManager({ scope, roots }: { scope: "itens" | "feiticos"; roots: [string, string][] }) {
  const editing = useEditing(); const router = useRouter();
  const [rows, setRows] = useState<Row[] | null>(null); const [hidden, setHidden] = useState<Row[]>([]);
  const [pick, setPick] = useState(""); const [fresh, setFresh] = useState("");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  if (!editing) return null;
  async function load() {
    const sb = createClient(); setErr(null);
    const [{ data: defs, error: e1 }, { data: used, error: e2 }] = await Promise.all([
      sb.from("tag_defs").select("*").eq("scope", scope).order("sort_order").order("title"),
      sb.from(scope === "itens" ? "items" : "spells").select("tags").is("campaign_id", null),
    ]);
    if (e1 || e2) { setRows([]); return setErr(friendly((e1 ?? e2)!.message)); }
    const inUse = ((used ?? []) as Used[]).flatMap((r) => r.tags ?? []);
    const byTitle = new Map(((defs ?? []) as TagDef[]).map((d) => [d.title, d]));
    const titles = Array.from(new Set([...((defs ?? []) as TagDef[]).map((d) => d.title), ...inUse.map((t) => t.title)]));
    const all = titles.map((t) => ({ title: t, on: byTitle.get(t)?.in_filter ?? true, parent: byTitle.get(t)?.parent ?? "", color: byTitle.get(t)?.color ?? inUse.find((x) => x.title === t)?.color ?? "gray" }));
    setRows(all.filter((r) => r.on).map(({ title, parent, color }) => ({ title, parent, color })));
    setHidden(all.filter((r) => !r.on).map(({ title, parent, color }) => ({ title, parent, color })));
    setPick(""); setFresh("");
  }
  const set = (i: number, p: Partial<Row>) => setRows((r) => r!.map((x, j) => (j === i ? { ...x, ...p } : x)));
  function add() {
    const title = (fresh.trim() || pick).trim(); if (!title) return;
    if (rows!.some((r) => r.title === title)) return setErr(`“${title}” já está na barra.`);
    if (roots.some(([v]) => v === title)) return setErr(`“${title}” é nome de um grupo fixo; use outro título.`);
    const old = hidden.find((h) => h.title === title);
    setRows([...rows!, old ?? { title, parent: "", color: "gray" }]); setHidden(hidden.filter((h) => h.title !== title)); setPick(""); setFresh(""); setErr(null);
  }
  function remove(i: number) { const r = rows![i]; setHidden([...hidden, { ...r, parent: "" }]); setRows(rows!.filter((_, j) => j !== i).map((x) => (x.parent === r.title ? { ...x, parent: "" } : x))); }
  async function save() {
    if (!rows) return;
    const rootKeys = new Set(roots.map(([v]) => v)); const byTitle = new Map(rows.map((r) => [r.title, r]));
    for (const r of rows) {
      if (r.parent && !byTitle.has(r.parent) && !rootKeys.has(r.parent)) return setErr(`O grupo de “${r.title}” não está mais na barra.`);
      const up = byTitle.get(r.parent); if (up?.parent && !rootKeys.has(up.parent)) return setErr(`“${r.parent}” já está dentro de outro botão: use só um nível de subtags.`);
    }
    setBusy(true); setErr(null);
    const payload = [...rows.map((r) => ({ ...r, in_filter: true })), ...hidden.map((r) => ({ ...r, parent: null, in_filter: false }))]
      .map((r, i) => ({ scope, title: r.title, parent: r.parent || null, in_filter: r.in_filter, color: r.color, sort_order: i }));
    const { error } = await createClient().from("tag_defs").upsert(payload, { onConflict: "scope,title" });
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
            <p className="text-xs text-parch-500">Estes são os botões do filtro “Mostrar” desta página. Remover tira só o botão da barra: a tag continua nos cards. “Fica dentro de” faz do botão uma subtag, que só aparece quando o grupo escolhido está marcado.</p>
            {rows.length === 0 && <p className="text-xs text-parch-500">Nenhum botão de tag na barra.</p>}
            {rows.map((r, i) => (
              <div key={r.title} className="grid items-center gap-2 sm:grid-cols-[1fr_10rem_6.5rem_auto]">
                <span className="px-1 font-semibold">{r.title}</span>
                <select className="input" aria-label={`Fica dentro de, para ${r.title}`} value={r.parent} onChange={(e) => set(i, { parent: e.target.value })}>
                  <option value="">— nenhum grupo —</option>
                  {roots.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  {rows.filter((x) => x.title !== r.title && !x.parent).map((x) => <option key={x.title} value={x.title}>{x.title}</option>)}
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
