"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { friendly } from "@/lib/errors";
import { refreshPublicContent } from "@/app/actions/revalidate";
import { TAG_COLORS, type TagDef } from "@/lib/tags";
import { Modal } from "./Modal";
import { useEditing } from "./master";

type Row = { title: string; parent: string; in_filter: boolean; color: string };

/** Mestre: define quais tags entram nos filtros da página e quais são subtags de outra. */
export function TagManager({ scope }: { scope: "itens" | "feiticos" }) {
  const editing = useEditing(); const router = useRouter();
  const [rows, setRows] = useState<Row[] | null>(null); const [orig, setOrig] = useState<string[]>([]); const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  if (!editing) return null;
  async function load() {
    const sb = createClient(); setErr(null);
    const [{ data: defs, error: e1 }, { data: used, error: e2 }] = await Promise.all([
      sb.from("tag_defs").select("*").eq("scope", scope).order("sort_order").order("title"),
      sb.from(scope === "itens" ? "items" : "spells").select("tags").is("campaign_id", null),
    ]);
    if (e1 || e2) return window.alert(friendly((e1 ?? e2)!.message));
    const byTitle = new Map(((defs ?? []) as TagDef[]).map((d) => [d.title, d]));
    const titles = Array.from(new Set([...(defs ?? []).map((d: TagDef) => d.title), ...((used ?? []) as { tags: { title: string; color: string }[] }[]).flatMap((r) => (r.tags ?? []).map((t) => t.title))]));
    const colorOf = (t: string) => ((used ?? []) as { tags: { title: string; color: string }[] }[]).flatMap((r) => r.tags ?? []).find((x) => x.title === t)?.color ?? "gray";
    setOrig(((defs ?? []) as TagDef[]).map((d) => d.title));
    setRows(titles.map((t) => ({ title: t, parent: byTitle.get(t)?.parent ?? "", in_filter: byTitle.get(t)?.in_filter ?? true, color: byTitle.get(t)?.color ?? colorOf(t) })));
  }
  const set = (i: number, p: Partial<Row>) => setRows((r) => r!.map((x, j) => (j === i ? { ...x, ...p } : x)));
  async function save() {
    if (!rows) return;
    const clean = rows.map((r) => ({ ...r, title: r.title.trim() })).filter((r) => r.title);
    const titles = new Set(clean.map((r) => r.title));
    if (titles.size !== clean.length) return setErr("Há duas tags com o mesmo título.");
    for (const r of clean) {
      if (r.parent && !titles.has(r.parent)) return setErr(`A tag maior de “${r.title}” não existe.`);
      if (r.parent && clean.find((x) => x.title === r.parent)?.parent) return setErr(`“${r.parent}” já é subtag de outra: use só um nível de subtags.`);
      if (r.parent === r.title) return setErr(`“${r.title}” não pode ser subtag dela mesma.`);
    }
    setBusy(true); setErr(null); const sb = createClient();
    const { error } = await sb.from("tag_defs").upsert(clean.map((r, i) => ({ scope, title: r.title, parent: r.parent || null, in_filter: r.in_filter, color: r.color, sort_order: i })), { onConflict: "scope,title" });
    const gone = orig.filter((t) => !titles.has(t));
    const del = gone.length && !error ? await sb.from("tag_defs").delete().eq("scope", scope).in("title", gone) : { error: null };
    setBusy(false);
    if (error || del.error) return setErr(friendly((error ?? del.error)!.message));
    await refreshPublicContent(); router.refresh(); setRows(null);
  }
  return (
    <>
      <button type="button" className="btn btn-sm mb-4" onClick={load}>🏷 Gerenciar tags e filtros</button>
      {rows && (
        <Modal title="Tags e filtros" onClose={() => setRows(null)}>
          <div className="space-y-3 text-sm">
            <p className="text-xs text-parch-500">“Filtro” coloca a tag nos filtros da página. A “tag maior” faz dela uma subtag: ela só aparece no filtro quando a tag maior está marcada. Um nível de subtags.</p>
            {rows.map((r, i) => (
              <div key={i} className="grid items-center gap-2 sm:grid-cols-[1fr_9rem_7rem_5rem_auto]">
                <input className="input" aria-label={`Título da tag ${i + 1}`} value={r.title} onChange={(e) => set(i, { title: e.target.value })} />
                <select className="input" aria-label={`Tag maior de ${r.title}`} value={r.parent} onChange={(e) => set(i, { parent: e.target.value })}>
                  <option value="">— tag principal —</option>
                  {rows.filter((x, j) => j !== i && x.title.trim() && !x.parent).map((x) => <option key={x.title} value={x.title}>{x.title}</option>)}
                </select>
                <select className="input" aria-label={`Cor de ${r.title}`} value={r.color} onChange={(e) => set(i, { color: e.target.value })}>{Object.entries(TAG_COLORS).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}</select>
                <label className="flex items-center gap-1"><input type="checkbox" checked={r.in_filter} onChange={(e) => set(i, { in_filter: e.target.checked })} /> Filtro</label>
                <button type="button" className="btn btn-sm btn-danger" onClick={() => setRows(rows.filter((_, j) => j !== i))}>Remover</button>
              </div>
            ))}
            <button type="button" className="btn btn-sm" onClick={() => setRows([...rows, { title: "", parent: "", in_filter: true, color: "gray" }])}>+ Nova tag</button>
            {err && <p role="alert" className="text-sm text-red-400">{err}</p>}
            <div><button type="button" className="btn btn-primary" disabled={busy} onClick={save}>Salvar</button></div>
          </div>
        </Modal>
      )}
    </>
  );
}
