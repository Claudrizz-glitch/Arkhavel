"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useEditing } from "./edit/master";

export type Omen = { card: string; text: string };

/** Presságios do Baralho Arcano. Lidos no navegador de quem está logado: o banco só os entrega ao Mestre. */
export function useOmens(itemId: string, enabled: boolean) {
  const [omens, setOmens] = useState<Omen[]>([]);
  useEffect(() => {
    if (!enabled) { setOmens([]); return; }
    let live = true;
    createClient().from("item_secrets").select("omens").eq("item_id", itemId).maybeSingle()
      .then(({ data }: { data: { omens: Omen[] } | null }) => { if (live) setOmens(data?.omens ?? []); });
    return () => { live = false; };
  }, [itemId, enabled]);
  return omens;
}

/** Tabela de consulta para narrar: todas as cartas à vista, sem sorteio. */
export function OmenTable({ omens }: { omens: Omen[] }) {
  if (!omens.length) return null;
  return (
    <details open className="rounded-md border border-gold-600/40">
      <summary className="cursor-pointer px-2 py-1 text-xs text-gold-300">🔒 Presságios das cartas (só você vê)</summary>
      <div>
        <table className="w-full text-xs">
          <caption className="sr-only">Presságio de cada carta</caption>
          <thead className="text-left text-gold-300"><tr><th className="px-2 py-1">Carta</th><th className="px-2 py-1">Presságio</th></tr></thead>
          <tbody>{omens.map((o) => (
            <tr key={o.card} className="border-t border-ink-700 align-top odd:bg-ink-800/60">
              <td className="whitespace-nowrap px-2 py-1 font-semibold text-parch-100">{o.card}</td><td className="px-2 py-1 text-parch-300">{o.text}</td>
            </tr>))}</tbody>
        </table>
      </div>
    </details>
  );
}

/** Na página de Itens: só aparece no modo de edição do Mestre (some em "Ver como jogador"). */
export function MasterOmens({ itemId }: { itemId: string }) {
  const editing = useEditing();
  const omens = useOmens(itemId, editing);
  return editing ? <div className="mt-2"><OmenTable omens={omens} /></div> : null;
}
