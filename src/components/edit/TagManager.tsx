"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { friendly } from "@/lib/errors";
import { refreshPublicContent } from "@/app/actions/revalidate";
import { TAG_COLORS, type TagDef } from "@/lib/tags";
import { Modal } from "./Modal";
import { useEditing } from "./master";

type Row = { title: string; parent: string; in_filter: boolean; color: string; saved: boolean };
type Used = { tags: { title: string; color: string }[] | null };

/** Mestre: cria e remove tags, escolhe quais viram botão no filtro “Mostrar” e quais ficam dentro de outra (subtag).
 *  `roots` são os grupos fixos do filtro da página (ex.: Equipamentos): uma tag pode ficar dentro deles. */
export function TagManager({ scope, roots }: { scope: "itens" | "feiticos"; roots: [string, string][] }) {
  const editing = useEditing(); const router = useRouter();
  const [rows, setRows] = useState<Row[] | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  if (!editing) return null;
  async function load() {
    const sb = createClient(); setErr(null);
    const [{ data: defs, error: e1 }, { data: used, error: e2 }] = await Promise.all([
      sb.from("tag_defs").select("*").eq("scope", scope).order("sort_order").order("title"),
      sb.from(scope === "itens" ? "items" : "spells").select("tags").is("campaign_id", null),
    ]);
    if (e1 || e2) return setErr(friendly((e1 ?? e2)!.message));
    const inUse = ((used ?? []) as Used[]).flatMap((r) => r.tags ?? []);
    const byTitle = new Map(((defs ?? []) as TagDef[]).map((d) => [d.title, d]));
    const titles = Array.from(new Set([...((defs ?? []) as TagDef[]).map((d) => d.title), ...inUse.map((t) => t.title)]));
    setRows(titles.map((t) => ({ title: t, parent: byTitle.get(t)?.parent ?? "", in_filter: byTitle.get(t)?.in_filter ?? true, color: byTitle.get(t)?.color ?? inUse.find((x) => x.title === t)?.color ?? "gray", saved: true })));
  }
  const set = (i: number, p: Partial<Row>) => setRows((r) => r!.map((x, j) => (j === i ? { ...x, ...p } : x)));
  async function save() {
    if (!rows) return;
    const clean = rows.map((r) => ({ ...r, title: r.title.trim() })).filter((r) => r.title);
    const titles = new Set(clean.map((r) => r.title)); const rootKeys = new Set(roots.map(([v]) => v));
    if (titles.size !== clean.length) return setErr("Há duas tags com o mesmo título.");
    for (const r of clean) {
      if (rootKeys.has(r.title)) return setErr(`“${r.title}” é nome de um grupo fixo; use outro título.`);
      if (r.parent && !titles.has(r.parent) && !rootKeys.has(r.parent)) return setErr(`O grupo de “${r.title}” não existe mais.`);
      if (r.parent && clean.find((x) => x.title === r.parent)?.parent && !rootKeys.has(clean.find((x) => x.title === r.parent)!.parent)) return setErr(`“${r.parent}” já está dentro de outra tag: use só um nível de subtags.`);
    }
    setBusy(true); setErr(null);
    const { error } = await createClient().from("tag_defs").upsert(clean.map((r, i) => ({ scope, title: r.title, parent: r.parent || null, in_filter: r.in_filter, color: r.color, sort_order: i })), { onConflict: "scope,title" });
    setBusy(false);
    if (error) return setErr(friendly(error.message));
    await refreshPublicContent(); router.refresh(); setRows(null);
  }
  async function remove(i: number) {
    const r = rows![i];
    if (!r.saved) return setRows(rows!.filter((_, j) => j !== i));
    if (!window.confirm(`Remover a tag “${r.title}”? Ela some de todos os cards e dos filtros. Não dá para desfazer.`)) return;
    setBusy(true); setErr(null);
    const { error } = await createClient().rpc("tag_remove", { p_scope: scope, p_title: r.title });
    setBusy(false);
    if (error) return setErr(friendly(error.message));
    await refreshPublicContent(); router.refresh(); await load();
  }
  return (
    <>
      <button type="button" className="btn btn-sm mb-4" onClick={load}>🏷 Gerenciar tags e filtros</button>
      {(rows || err) && (
        <Modal title="Tags e filtros" onClose={() => { setRows(null); setErr(null); }}>
          <div className="space-y-3 text-sm">
            <ul className="list-disc space-y-1 pl-5 text-xs text-parch-500">
              <li><b className="text-gold-300">Botão no filtro</b>: marcada, a tag vira um botão no filtro “Mostrar” da página. Desmarcada, ela só aparece nos cards.</li>
              <li><b className="text-gold-300">Fica dentro de</b>: faz da tag uma subtag. O botão dela só aparece quando o grupo escolhido está marcado.</li>
              <li><b className="text-gold-300">Remover</b> apaga a tag de todos os cards. “+ Nova tag” só cria o botão; coloque a tag nos cards pelo editor de cada um.</li>
            </ul>
            {rows?.map((r, i) => (
              <div key={i} className="grid items-center gap-2 sm:grid-cols-[1fr_10rem_6.5rem_8rem_auto]">
                {r.saved ? <span className="px-1 font-semibold">{r.title}</span>
                  : <input className="input" placeholder="Título da nova tag" aria-label={`Título da tag ${i + 1}`} value={r.title} onChange={(e) => set(i, { title: e.target.value })} />}
                <select className="input" aria-label={`Fica dentro de, para ${r.title || "nova tag"}`} value={r.parent} onChange={(e) => set(i, { parent: e.target.value })}>
                  <option value="">— nenhum grupo —</option>
                  {roots.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  {rows.filter((x, j) => j !== i && x.title.trim() && !x.parent).map((x) => <option key={x.title} value={x.title}>{x.title}</option>)}
                </select>
                <select className="input" aria-label={`Cor de ${r.title || "nova tag"}`} value={r.color} onChange={(e) => set(i, { color: e.target.value })}>{Object.entries(TAG_COLORS).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}</select>
                <label className="flex items-center gap-1"><input type="checkbox" checked={r.in_filter} onChange={(e) => set(i, { in_filter: e.target.checked })} /> Botão no filtro</label>
                <button type="button" className="btn btn-sm btn-danger" disabled={busy} onClick={() => remove(i)}>Remover</button>
              </div>
            ))}
            <button type="button" className="btn btn-sm" onClick={() => setRows([...(rows ?? []), { title: "", parent: "", in_filter: true, color: "gray", saved: false }])}>+ Nova tag</button>
            {err && <p role="alert" className="text-sm text-red-400">{err}</p>}
            <div><button type="button" className="btn btn-primary" disabled={busy || !rows} onClick={save}>Salvar</button></div>
          </div>
        </Modal>
      )}
    </>
  );
}
