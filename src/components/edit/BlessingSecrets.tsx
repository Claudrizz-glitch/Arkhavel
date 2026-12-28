"use client";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { friendly } from "@/lib/errors";
import { Msg } from "../client";
import { Modal } from "./Modal";
import { useEditing } from "./master";
import { reloadTrials } from "./BlessingTrial";

const FIELDS = [
  { table: "blessing_complete", label: "O que a Bênção Completa faz", help: "Aparece só na ficha de quem recebeu esta bênção como Completa (e para você)." },
  { table: "blessing_final", label: "Forma final (anotação do Mestre)", help: "Só você lê. Nenhum jogador vê, nem quem tem a Completa." },
  { table: "blessing_trials", label: "Prova da Igreja", help: "Só você lê. Aparece no card desta bênção." },
] as const;

/** Textos secretos de uma bênção. Nunca entram na página pública: são lidos só quando o Mestre abre a janela. */
export function BlessingSecrets({ id, name }: { id: string; name: string }) {
  const editing = useEditing();
  const [texts, setTexts] = useState<string[] | null>(null); const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "erro"; text: string } | null>(null);
  if (!editing) return null;
  async function open() {
    const sb = createClient(); setMsg(null);
    const res = await Promise.all(FIELDS.map((f) => sb.from(f.table).select("description").eq("blessing_id", id).maybeSingle()));
    const err = res.find((r) => r.error)?.error;
    if (err) return window.alert(friendly(err.message));
    setTexts(res.map((r) => (r.data as { description: string } | null)?.description ?? ""));
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const sb = createClient(); setBusy(true); setMsg(null);
    for (const [i, f] of FIELDS.entries()) {
      const text = (texts?.[i] ?? "").trim();
      const { error } = text ? await sb.from(f.table).upsert({ blessing_id: id, description: text }) : await sb.from(f.table).delete().eq("blessing_id", id);
      if (error) { setBusy(false); return setMsg({ kind: "erro", text: friendly(error.message) }); }
    }
    reloadTrials(); setBusy(false); setMsg({ kind: "ok", text: "Salvo. A prova no card atualiza ao recarregar a página." });
  }
  return (
    <span className="font-sans">
      <button type="button" className="btn btn-sm" title="Bênção Completa (secreto)" aria-label={`Bênção Completa de ${name}`} onClick={open}>☀</button>
      {texts && (
        <Modal title={`${name} — Bênção Completa`} onClose={() => setTexts(null)}>
          <form className="card space-y-3" onSubmit={save}>
            {FIELDS.map((f, i) => (
              <div key={f.table}>
                <label className="label" htmlFor={f.table}>{f.label}</label>
                <textarea id={f.table} className="input" rows={5} value={texts[i]} onChange={(e) => setTexts(texts.map((t, j) => (j === i ? e.target.value : t)))} />
                <p className="mt-1 text-xs text-parch-500">{f.help}</p>
              </div>))}
            <Msg m={msg} />
            <button className="btn btn-primary" disabled={busy}>Salvar</button>
          </form>
        </Modal>
      )}
    </span>
  );
}
