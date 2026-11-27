"use client";
import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { friendly } from "@/lib/errors";
import { refreshPublicContent } from "@/app/actions/revalidate";
import type { ProgRow, ProgTable, Race, Variant } from "@/lib/types";
import dynamic from "next/dynamic";
import { Modal } from "./Modal";
import { useEditing } from "./master";

const RaceAdmin = dynamic(() => import("../RacesAdmin").then((m) => m.RaceAdmin), { ssr: false, loading: () => <p className="text-sm text-parch-500">Abrindo o editor…</p> });

type Data = { race: Race; variants: Variant[]; tables: ProgTable[]; rows: ProgRow[]; usage: Record<string, number> };

/** O Forjado não tem card próprio (vive no contrato Forjar), então só oferece a edição. */
export function RaceEditButton({ name }: { name: string }) { return <RaceControls slug="forjado" name={name} noHide />; }

/** Editar uma raça (textos, tags, campos, variantes e tabela) sem sair da página. */
export function RaceControls({ slug, name, hidden = false, noHide = false }: { slug: string; name: string; hidden?: boolean; noHide?: boolean }) {
  const editing = useEditing(); const router = useRouter(); const [data, setData] = useState<Data | null>(null);
  const load = useCallback(async () => {
    const sb = createClient();
    const { data: race, error } = await sb.from("races").select("*").eq("slug", slug).single();
    if (error) return window.alert(friendly(error.message));
    const r = race as Race;
    const tables = r.slug === "druida" ? [r.default_progression, "druida_puro"] : [r.default_progression];
    const [vs, tabs, rows, used] = await Promise.all([
      sb.from("race_variants").select("*").eq("race_slug", slug).order("name"), sb.from("progression_tables").select("*").in("slug", tables),
      sb.from("progression_rows").select("*").in("table_slug", tables).order("level"), sb.from("characters").select("progression_slug")]);
    const usage: Record<string, number> = {};
    (used.data ?? []).forEach((u: { progression_slug: string }) => { usage[u.progression_slug] = (usage[u.progression_slug] ?? 0) + 1; });
    setData({ race: r, variants: (vs.data ?? []) as Variant[], tables: (tabs.data ?? []) as ProgTable[], rows: (rows.data ?? []) as ProgRow[], usage });
  }, [slug]);
  if (!editing) return null;
  async function toggleHidden() {
    if (!hidden && !window.confirm(`Ocultar “${name}” da página de raças? Nada é apagado e as fichas continuam funcionando.`)) return;
    const { error } = await createClient().from("races").update({ hidden: !hidden }).eq("slug", slug);
    if (error) return window.alert(friendly(error.message));
    await refreshPublicContent(); router.refresh();
  }
  return (
    <span className="inline-flex shrink-0 gap-1 font-sans">
      <button type="button" className="btn btn-sm" aria-label={`Editar ${name}`} title="Editar" onClick={load}>✎</button>
      {!noHide && <button type="button" className="btn btn-sm" title={hidden ? "Mostrar na página" : "Ocultar da página"} aria-label={`${hidden ? "Mostrar" : "Ocultar"} ${name}`} onClick={toggleHidden}>{hidden ? "Mostrar" : "🗑"}</button>}
      {data && <Modal title={`Editar ${name}`} onClose={() => setData(null)}><RaceAdmin {...data} onChanged={load} /></Modal>}
    </span>
  );
}

export function HiddenRaces({ races }: { races: { slug: string; name: string }[] }) {
  const editing = useEditing();
  if (!editing || races.length === 0) return null;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 rounded-md border border-dashed border-ink-600 p-2 text-sm">
      <span className="text-parch-500">Raças ocultas:</span>
      {races.map((r) => <span key={r.slug} className="flex items-center gap-2">{r.name}<RaceControls slug={r.slug} name={r.name} hidden /></span>)}
    </div>
  );
}
