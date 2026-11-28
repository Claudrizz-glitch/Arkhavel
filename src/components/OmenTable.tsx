"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useEditing } from "./edit/master";

export type Omen = { card: string; text: string; group?: string; verdict?: string };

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

/** Tabela de consulta para narrar, agrupada pelo tipo de presságio: o cabeçalho do grupo dá o veredito de relance
 *  e cada carta, o detalhe. A ordem é a gravada no banco. */
export function OmenTable({ omens }: { omens: Omen[] }) {
  if (!omens.length) return null;
  const groups = Array.from(new Set(omens.map((o) => o.group ?? "")));
  return (
    <details open className="rounded-md border border-gold-600/40">
      <summary className="cursor-pointer px-2 py-1 text-xs text-gold-300">🔒 Presságios das cartas (só você vê)</summary>
      <table className="w-full text-xs">
        <caption className="sr-only">Presságio de cada carta, por tipo</caption>
        <thead className="sr-only"><tr><th>Carta</th><th>Presságio</th></tr></thead>
        {groups.map((g) => {
          const cards = omens.filter((o) => (o.group ?? "") === g);
          return (
            <tbody key={g}>
              {g && (
                <tr className="border-t border-gold-600/40 bg-gold-600/20">
                  <th colSpan={2} scope="rowgroup" className="px-2 py-1.5 text-left font-normal">
                    <b className="mr-2 text-sm uppercase tracking-wide text-gold-300">{g}</b><span className="text-parch-100">{cards[0].verdict}</span>
                  </th>
                </tr>)}
              {cards.map((o) => (
                <tr key={o.card} className="border-t border-ink-700 align-top">
                  <td className="w-28 px-2 py-1.5 font-semibold text-parch-100">{o.card}</td><td className="px-2 py-1.5 text-parch-300">{o.text}</td>
                </tr>))}
            </tbody>);
        })}
      </table>
    </details>
  );
}

/** Na página de Itens: só aparece no modo de edição do Mestre (some em "Ver como jogador"). */
export function MasterOmens({ itemId }: { itemId: string }) {
  const editing = useEditing();
  const omens = useOmens(itemId, editing);
  return editing ? <div className="mt-2"><OmenTable omens={omens} /></div> : null;
}
