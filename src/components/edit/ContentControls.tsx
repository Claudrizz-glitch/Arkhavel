"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { friendly } from "@/lib/errors";
import { refreshPublicContent } from "@/app/actions/revalidate";
import { KIND_DEFS } from "@/lib/content-config";
import dynamic from "next/dynamic";
import { Modal } from "./Modal";
import { useEditing } from "./master";

// O editor só é baixado quando o Mestre abre a janela: as páginas dos jogadores continuam leves.
const ContentEditor = dynamic(() => import("../ContentEditor").then((m) => m.ContentEditor), { ssr: false, loading: () => <p className="text-sm text-parch-500">Abrindo o editor…</p> });

type Row = Record<string, any>;
type Open = { userId: string; row: Row | null; lookups: Record<string, [string, string][]> };

/** Carrega o que o editor precisa só quando o Mestre abre a janela. */
async function prepare(kind: string, id?: string): Promise<Open> {
  const sb = createClient(); const def = KIND_DEFS[kind];
  const { data: { session } } = await sb.auth.getSession();
  if (!session) throw new Error("Sua sessão expirou. Entre novamente.");
  let row: Row | null = null;
  if (id) { const { data, error } = await sb.from(def.table).select("*").eq("id", id).single(); if (error) throw new Error(friendly(error.message)); row = data; }
  const lookups: Open["lookups"] = {};
  if (kind === "criaturas") { const { data } = await sb.from("regions").select("id,name").neq("status", "archived").order("name"); lookups.regions = ((data ?? []) as { id: string; name: string }[]).map((r) => [r.id, r.name]); }
  return { userId: session.user.id, row, lookups };
}

function useEditorModal(kind: string) {
  const [open, setOpen] = useState<Open | null>(null);
  const show = async (id?: string) => { try { setOpen(await prepare(kind, id)); } catch (e) { window.alert((e as Error).message); } };
  return { open, show, hide: () => setOpen(null) };
}

/** Editar e excluir um card de conteúdo, direto na página. */
export function ItemControls({ kind, id, name }: { kind: string; id: string; name: string }) {
  const editing = useEditing(); const router = useRouter();
  const { open, show, hide } = useEditorModal(kind); const [busy, setBusy] = useState(false);
  if (!editing) return null;
  const def = KIND_DEFS[kind];
  async function remove() {
    if (!window.confirm(`Excluir “${name}” definitivamente?`)) return;
    const sb = createClient(); setBusy(true);
    let { data, error } = await sb.from(def.table).delete().eq("id", id).select("id");
    if (error?.code === "23503") {
      if (!window.confirm(`“${name}” está em uso em fichas, então não pode ser apagado. Arquivar? Ele sai do site e continua nas fichas.`)) { setBusy(false); return; }
      ({ data, error } = await sb.from(def.table).update({ status: "archived" }).eq("id", id).select("id"));
    }
    if (error || !data?.length) { setBusy(false); return window.alert(error ? friendly(error.message) : "Nada foi alterado: confira se você está com o perfil de Mestre."); }
    await refreshPublicContent(); router.refresh(); setBusy(false);
  }
  return (
    <span className="inline-flex shrink-0 gap-1 font-sans">
      <button type="button" className="btn btn-sm" disabled={busy} aria-label={`Editar ${name}`} title="Editar" onClick={(e) => { e.preventDefault(); show(id); }}>✎</button>
      <button type="button" className="btn btn-sm btn-danger" disabled={busy} aria-label={`Excluir ${name}`} title="Excluir" onClick={(e) => { e.preventDefault(); remove(); }}>🗑</button>
      {open && <Modal title={`Editar ${def.singular}`} onClose={hide}><ContentEditor kind={kind} base="" onDone={hide} {...open} /></Modal>}
    </span>
  );
}

function AddButton({ kind, label, initial }: { kind: string; label: string; initial?: Row }) {
  const { open, show, hide } = useEditorModal(kind);
  return (
    <>
      <button type="button" className="btn btn-sm btn-primary" onClick={() => show()}>+ {label}</button>
      {open && <Modal title={label} onClose={hide}><ContentEditor kind={kind} base="" onDone={hide} initial={initial} {...open} /></Modal>}
    </>
  );
}

export type AddOption = { kind: string; label: string; initial?: Record<string, unknown> };
/** Barra do Mestre com os botões de criação da página. */
export function AddBar({ options }: { options: AddOption[] }) {
  const editing = useEditing();
  if (!editing) return null;
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-md border border-dashed border-gold-600/40 p-2">
      <span className="text-xs text-parch-500">Mestre:</span>
      {options.map((o) => <AddButton key={o.label} {...o} />)}
      <a className="ml-auto text-xs" href={`/painel/sistema/${options[0].kind}?s=draft`}>ver rascunhos e arquivados</a>
    </div>
  );
}
