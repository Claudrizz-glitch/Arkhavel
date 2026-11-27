"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { friendly } from "@/lib/errors";
import { Msg } from "./client";
import { refreshPublicContent } from "@/app/actions/revalidate";
import { ProgressionTable } from "./ProgressionEditor";
import { cleanFields } from "./edit/ExtraFields";
import { ExtraFieldsEditor } from "./edit/ExtraFieldsEditor";
import { slugify } from "@/lib/content-config";
import type { ExtraField, ProgRow, ProgTable, Race, RaceTrait, Variant } from "@/lib/types";

const TONES: [RaceTrait["tone"], string][] = [["corpo", "Corpo (vinho)"], ["magia", "Magia (roxo)"], ["perfil", "Perfil (dourado)"]];

/** Uma raça: textos, tags do card, campos livres, variantes e tabela(s) de progressão.
 *  Os parâmetros mecânicos (imunidades, quem conjura etc.) não mudam ao editar o texto. */
export function RaceAdmin({ race, variants, tables, rows, usage, onChanged }: { race: Race; variants: Variant[]; tables: ProgTable[]; rows: ProgRow[]; usage: Record<string, number>; onChanged?: () => unknown }) {
  const sb = useMemo(() => createClient(), []); const router = useRouter();
  const [msg, setMsg] = useState<{ kind: "ok" | "erro"; text: string } | null>(null); const [busy, setBusy] = useState(false);
  const [traits, setTraits] = useState<RaceTrait[]>(race.traits ?? []);
  const [extra, setExtra] = useState<ExtraField[]>(race.extra_fields ?? []);
  async function done(error: { message: string } | null, ok: string) {
    setBusy(false);
    if (error) { setMsg({ kind: "erro", text: friendly(error.message) }); return false; }
    setMsg({ kind: "ok", text: ok }); await refreshPublicContent(); router.refresh(); await onChanged?.(); return true;
  }
  async function saveRace(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true);
    const { error } = await sb.from("races").update({
      name: String(f.get("name")), description: String(f.get("description")), notes: String(f.get("notes")),
      traits: traits.map((t) => ({ ...t, label: t.label.trim() })).filter((t) => t.label), extra_fields: cleanFields(extra),
    }).eq("slug", race.slug);
    await done(error, "Raça salva.");
  }
  async function saveVariant(e: React.FormEvent<HTMLFormElement>, v: Variant) {
    e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true);
    const { error } = await sb.from("race_variants").update({ name: String(f.get("name")), description: String(f.get("description")) }).eq("race_slug", v.race_slug).eq("slug", v.slug);
    await done(error, `Variante “${String(f.get("name"))}” salva.`);
  }
  async function addVariant(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget; const name = String(new FormData(form).get("name")).trim();
    if (!name) return; setBusy(true);
    const { error } = await sb.from("race_variants").insert({ race_slug: race.slug, slug: slugify(name).replace(/-/g, "_"), name, description: "" });
    if (await done(error, `Variante “${name}” criada.`)) form.reset();
  }
  async function removeVariant(v: Variant) {
    if (!window.confirm(`Excluir a variante “${v.name}”?`)) return; setBusy(true);
    const { error } = await sb.from("race_variants").delete().eq("race_slug", v.race_slug).eq("slug", v.slug);
    await done(error?.message.includes("foreign key") ? { message: `A variante “${v.name}” está em uso em fichas e não pode ser excluída.` } : error, "Variante excluída.");
  }
  const setTrait = (i: number, patch: Partial<RaceTrait>) => setTraits((l) => l.map((t, j) => (j === i ? { ...t, ...patch } : t)));
  return (
    <section id={race.slug} className="card scroll-mt-4 space-y-4">
      <form onSubmit={saveRace} className="space-y-3">
        <h2 className="card-title">{race.name}</h2>
        <div className="flex flex-wrap gap-2 text-xs"><span className="badge border-wine-400">{race.has_hp ? "Possui Vida" : "Sem Vida"}</span><span className="badge border-arcane-500">{race.has_mana ? "Possui Mana" : "Sem Mana"}</span>{!race.can_cast && <span className="badge border-parch-500">Não conjura</span>}{race.immune_supernatural && <span className="badge border-gold-600/60">Imune a Feitos Mágicos</span>}{race.feat_bonus > 0 && <span className="badge border-gold-600/60">+{race.feat_bonus} em Feitos Mágicos</span>}</div>
        <div className="grid gap-2 sm:grid-cols-3">
          <div><label className="label" htmlFor={`n-${race.slug}`}>Nome</label><input id={`n-${race.slug}`} name="name" className="input" defaultValue={race.name} required /></div>
        </div>
        <div><label className="label" htmlFor={`d-${race.slug}`}>Descrição</label><textarea id={`d-${race.slug}`} name="description" className="input" rows={4} defaultValue={race.description} /></div>
        <div><label className="label" htmlFor={`o-${race.slug}`}>Características e observações</label><textarea id={`o-${race.slug}`} name="notes" className="input" rows={3} defaultValue={race.notes} /></div>
        <fieldset className="space-y-2 rounded-md border border-ink-600 p-3">
          <legend className="px-1 text-sm text-gold-300">Tags do card</legend>
          {traits.map((t, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-[1fr_12rem_auto]">
              <input className="input" aria-label={`Texto da tag ${i + 1}`} value={t.label} onChange={(e) => setTrait(i, { label: e.target.value })} />
              <select className="input" aria-label={`Cor da tag ${i + 1}`} value={t.tone} onChange={(e) => setTrait(i, { tone: e.target.value as RaceTrait["tone"] })}>{TONES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              <button type="button" className="btn btn-sm btn-danger" onClick={() => setTraits((l) => l.filter((_, j) => j !== i))}>Remover</button>
            </div>))}
          <button type="button" className="btn btn-sm" onClick={() => setTraits((l) => [...l, { label: "", tone: "perfil" }])}>+ Adicionar tag</button>
        </fieldset>
        <ExtraFieldsEditor value={extra} onChange={setExtra} />
        <button className="btn btn-primary" disabled={busy}>Salvar raça</button>
      </form>
      <details className="rounded-md border border-ink-600 p-3" open={variants.length > 0 && variants.length <= 3}>
        <summary className="cursor-pointer text-gold-300">Variantes ({variants.length})</summary>
        <div className="mt-3 grid gap-3 lg:grid-cols-2">{variants.map((v) => (
          <form key={v.slug} onSubmit={(e) => saveVariant(e, v)} className="space-y-2 rounded-md border border-ink-700 p-3">
            <input name="name" aria-label={`Nome da variante ${v.name}`} className="input" defaultValue={v.name} required />
            <textarea name="description" aria-label={`Descrição da variante ${v.name}`} className="input" rows={5} defaultValue={v.description} />
            <div className="flex gap-2">
              <button className="btn btn-sm" disabled={busy}>Salvar variante</button>
              {v.slug !== "druida_puro" && <button type="button" className="btn btn-sm btn-danger ml-auto" disabled={busy} onClick={() => removeVariant(v)}>Excluir</button>}
            </div>
          </form>))}</div>
        <form onSubmit={addVariant} className="mt-3 flex gap-2">
          <input name="name" className="input" placeholder="Nome da nova variante" aria-label="Nome da nova variante" />
          <button className="btn btn-sm shrink-0" disabled={busy}>+ Adicionar variante</button>
        </form>
      </details>
      {tables.map((t) => (
        <details key={t.slug} className="rounded-md border border-ink-600 p-3">
          <summary className="cursor-pointer text-gold-300">Tabela de progressão — {t.name}</summary>
          <div className="mt-3"><ProgressionTable table={t} rows={rows.filter((r) => r.table_slug === t.slug)} used={usage[t.slug] ?? 0} /></div>
        </details>))}
      <Msg m={msg} />
    </section>
  );
}
