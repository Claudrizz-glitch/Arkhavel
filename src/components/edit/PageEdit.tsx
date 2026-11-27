"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { friendly } from "@/lib/errors";
import { refreshPublicContent } from "@/app/actions/revalidate";
import type { ExtraField, PageBlock } from "@/lib/types";
import { Msg } from "../client";
import { Modal } from "./Modal";
import { cleanFields } from "./ExtraFields";
import { ExtraFieldsEditor } from "./ExtraFieldsEditor";
import { useEditing } from "./master";

/** Grava, republica as páginas e atualiza a tela. Devolve a mensagem de erro, se houver. */
function useSave() {
  const router = useRouter(); const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null);
  async function save(write: (sb: ReturnType<typeof createClient>) => PromiseLike<{ data: unknown; error: { message: string } | null }>) {
    setBusy(true); setError(null);
    const { data, error } = await write(createClient());
    if (error || !(data as unknown[] | null)?.length) { setBusy(false); setError(error ? friendly(error.message) : "Nada foi alterado: confira se você está com o perfil de Mestre."); return false; }
    await refreshPublicContent(); router.refresh(); setBusy(false); return true;
  }
  return { save, busy, msg: error ? { kind: "erro" as const, text: error } : null };
}

/** Texto fixo de uma página (título, subtítulo, apresentação), com lápis para o Mestre. */
export function EditableText({ k, value, fallback, label }: { k: string; value: string; fallback: string; label: string }) {
  const editing = useEditing(); const [open, setOpen] = useState(false); const [text, setText] = useState(value);
  const { save, busy, msg } = useSave();
  if (!editing) return <>{value}</>;
  return (
    <>
      {value}
      <button type="button" className="relative z-10 ml-2 rounded border border-gold-600/50 bg-ink-900 px-1.5 align-middle font-sans text-xs text-gold-300 hover:border-gold-400" aria-label={`Editar ${label}`} title={`Editar ${label}`}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setText(value); setOpen(true); }}>✎</button>
      {open && (
        <Modal title={`Editar ${label}`} onClose={() => setOpen(false)}>
          <div className="space-y-3">
            <textarea className="input" rows={Math.min(10, Math.max(2, Math.ceil(text.length / 70)))} aria-label={label} value={text} onChange={(e) => setText(e.target.value)} />
            <Msg m={msg} />
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary" disabled={busy || !text.trim()} onClick={async () => { if (await save((sb) => sb.from("page_texts").upsert({ key: k, value: text.trim() }).select("key"))) setOpen(false); }}>Salvar</button>
              {value !== fallback && <button type="button" className="btn" disabled={busy} onClick={async () => { if (await save((sb) => sb.from("page_texts").delete().eq("key", k).select("key"))) setOpen(false); }}>Voltar ao texto original</button>}
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}

function BlockForm({ page, block, onDone }: { page: string; block: PageBlock | null; onDone: () => void }) {
  const [fields, setFields] = useState<ExtraField[]>(block?.extra_fields ?? []);
  const { save, busy, msg } = useSave();
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    const row = { page, title: String(f.get("title")).trim(), body_md: String(f.get("body_md")), sort_order: Number(f.get("sort_order")) || 0, extra_fields: cleanFields(fields) };
    if (await save((sb) => (block ? sb.from("page_blocks").update(row).eq("id", block.id).select("id") : sb.from("page_blocks").insert(row).select("id")))) onDone();
  }
  return (
    <form className="card space-y-3" onSubmit={submit}>
      <div><label className="label" htmlFor="b-title">Título</label><input id="b-title" name="title" className="input" defaultValue={block?.title ?? ""} required /></div>
      <div><label className="label" htmlFor="b-body">Texto (## título, - listas, **negrito**, tabelas com |, ![legenda](endereço da imagem))</label><textarea id="b-body" name="body_md" className="input" rows={8} defaultValue={block?.body_md ?? ""} /></div>
      <div className="w-40"><label className="label" htmlFor="b-order">Ordem</label><input id="b-order" name="sort_order" type="number" className="input" defaultValue={block?.sort_order ?? 0} /></div>
      <ExtraFieldsEditor value={fields} onChange={setFields} />
      <p className="text-xs text-parch-500">O card fica visível para todos assim que for salvo.</p>
      <Msg m={msg} />
      <button className="btn btn-primary" disabled={busy}>Salvar card</button>
    </form>
  );
}

export function BlockControls({ block }: { block: PageBlock }) {
  const editing = useEditing(); const [open, setOpen] = useState(false); const { save, busy } = useSave();
  if (!editing) return null;
  return (
    <span className="inline-flex shrink-0 gap-1 font-sans">
      <button type="button" className="btn btn-sm" aria-label={`Editar ${block.title}`} title="Editar" onClick={() => setOpen(true)}>✎</button>
      <button type="button" className="btn btn-sm btn-danger" disabled={busy} aria-label={`Excluir ${block.title}`} title="Excluir"
        onClick={() => { if (window.confirm(`Excluir o card “${block.title}” definitivamente?`)) save((sb) => sb.from("page_blocks").delete().eq("id", block.id).select("id")); }}>🗑</button>
      {open && <Modal title="Editar card" onClose={() => setOpen(false)}><BlockForm page={block.page} block={block} onDone={() => setOpen(false)} /></Modal>}
    </span>
  );
}

export function AddBlock({ page }: { page: string }) {
  const editing = useEditing(); const [open, setOpen] = useState(false);
  if (!editing) return null;
  return (
    <div className="mt-4">
      <button type="button" className="w-full rounded-lg border border-dashed border-gold-600/50 p-4 text-sm text-gold-300 hover:border-gold-400" onClick={() => setOpen(true)}>+ Adicionar card livre nesta página</button>
      {open && <Modal title="Novo card" onClose={() => setOpen(false)}><BlockForm page={page} block={null} onDone={() => setOpen(false)} /></Modal>}
    </div>
  );
}
