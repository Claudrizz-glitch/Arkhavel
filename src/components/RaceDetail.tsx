import { Card } from "@/components/ui";
import { ExtraFields } from "@/components/edit/ExtraFields";
import type { ProgRow, ProgTable, Race, Variant } from "@/lib/types";

/** Cor das tags: corpo = vinho, magia = arcano, perfil = dourado. */
const TONE = { corpo: "border-wine-400", magia: "border-arcane-500", perfil: "border-gold-600/60" } as const;

/** Tudo de uma raça: descrição, características, variantes e tabelas de progressão (sem cards recolhidos). */
export function RaceDetail({ r, vars, rows, tabs }: { r: Race; vars: Variant[]; rows: ProgRow[]; tabs: ProgTable[] }) {
  const tables = r.slug === "druida" ? [r.default_progression, "druida_puro"] : [r.default_progression];
  return (
    <>
      <Card plain>
        <p className="text-parch-300">{r.description}</p>
        {r.notes && <p className="mt-2 whitespace-pre-line text-sm text-parch-500">{r.notes}</p>}
        <ExtraFields fields={r.extra_fields} />
        {(r.traits ?? []).length > 0 && <p className="mt-3 flex flex-wrap gap-2 text-xs">{(r.traits ?? []).map((t, i) => <span key={i} className={`badge ${TONE[t.tone] ?? TONE.perfil}`}>{t.label}</span>)}</p>}
      </Card>
      {vars.length > 0 && (
        <Card title="Variantes" className="mt-4" plain><ul className="space-y-3">{vars.map((v) => <li key={v.slug}><h3 className="text-lg">{v.name}</h3><p className="whitespace-pre-line text-sm text-parch-300">{v.description || "Sem descrição cadastrada."}</p></li>)}</ul></Card>
      )}
      {tables.map((t) => {
        const tb = tabs.find((x) => x.slug === t); const list = rows.filter((x) => x.table_slug === t);
        return (
          <Card key={t} title={`Progressão — ${tb?.name ?? t}`} className="mt-4" plain>
            {tb?.notes && <p className="mb-2 text-xs text-parch-500">{tb.notes}</p>}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">Vida, Mana e dado de ataque básico por nível</caption>
                <thead><tr className="text-left text-gold-300"><th className="px-2 py-1">Nível</th><th className="px-2 py-1">Vida</th><th className="px-2 py-1">Mana</th><th className="px-2 py-1">Dado de AA</th></tr></thead>
                <tbody>{list.map((x) => (
                  <tr key={x.level} className="border-t border-ink-700">
                    <td className="px-2 py-1">{x.level}</td><td className="px-2 py-1">{x.max_hp ?? "—"}</td><td className="px-2 py-1">{x.max_mana ?? "—"}</td>
                    <td className="px-2 py-1">{x.aa_dice_count}d{x.aa_dice_sides}</td>
                  </tr>))}{list.length === 21 && (() => { const l = list[20]; return (
                  <tr className="border-t border-gold-600/40 bg-ink-900/60"><td className="px-2 py-1 text-gold-300">0 (especial)</td><td className="px-2 py-1">{l.max_hp === null ? "—" : l.max_hp * 2}</td><td className="px-2 py-1">{l.max_mana === null ? "—" : l.max_mana * 2}</td><td className="px-2 py-1">{l.aa_dice_count * 2}d{l.aa_dice_sides}</td></tr>); })()}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-parch-500">“—” significa que a raça não possui o recurso. O nível 0 é uma condição especial: dobra Vida, Mana, dado de ataque, Força de Massa e Velocidade do nível 21. “Dado de AA” é o dano do ataque básico naquele nível.</p>
          </Card>
        );
      })}
    </>
  );
}
