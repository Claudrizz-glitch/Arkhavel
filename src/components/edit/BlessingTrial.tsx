"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Markdown } from "../Markdown";
import { useEditing } from "./master";

// Uma busca só para todos os cards da página; o RLS só devolve linhas ao Mestre.
let trials: Promise<Map<string, string>> | null = null;
const load = () => (trials ??= Promise.resolve(createClient().from("blessing_trials").select("blessing_id,description"))
  .then(({ data }) => new Map(((data ?? []) as { blessing_id: string; description: string }[]).map((t) => [t.blessing_id, t.description]))));
export const reloadTrials = () => { trials = null; };

/** Prova da Igreja: aparece só para o Mestre e nunca entra na página pública. */
export function BlessingTrial({ id }: { id: string }) {
  const editing = useEditing();
  const [text, setText] = useState<string | null>(null);
  useEffect(() => { if (editing) void load().then((m) => setText(m.get(id) ?? null)); }, [editing, id]);
  if (!editing || !text) return null;
  return (
    <details className="mt-3 rounded-md border border-arcane-500/50 p-2 text-sm">
      <summary className="cursor-pointer text-arcane-400">Prova da Igreja (só você) · contrato individual</summary>
      <div className="mt-2 text-parch-100/90"><Markdown source={text} /></div>
    </details>
  );
}
