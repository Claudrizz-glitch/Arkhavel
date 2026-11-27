import type { ProgRow, Race } from "@/lib/types";
import { ExtraFields } from "./edit/ExtraFields";
import { RaceEditButton as RaceControlsForged } from "./edit/RaceControls";

/** Especificações do ser criado pelo contrato Forjar (dados da raça Forjado e da sua tabela). */
export function ForgedSpec({ race, rows }: { race: Race; rows: ProgRow[] }) {
  const last = rows.length === 21 ? rows[20] : null;
  return (
    <div className="mt-3 border-t border-gold-600/30 pt-3">
      <div className="flex items-start justify-between gap-2"><h3 className="text-lg">O ser criado: {race.name}</h3><RaceControlsForged name={race.name} /></div>
      <p className="mt-1 text-sm text-parch-300">{race.description}</p>
      {race.notes && <p className="mt-2 whitespace-pre-line text-sm text-parch-500">{race.notes}</p>}
      <ExtraFields fields={race.extra_fields} />
      <p className="mt-2 flex flex-wrap gap-2 text-xs">
        {!race.has_hp && <span className="badge border-wine-400">Sem Vida</span>}
        {race.mana_is_life && <span className="badge border-arcane-500">Mana = Vida (barra única)</span>}
        {race.immune_supernatural && <span className="badge border-gold-600/60">Imune a Feitos Mágicos</span>}
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="mb-1 text-left text-gold-300">Progressão do {race.name}</caption>
          <thead><tr className="text-left text-gold-300"><th className="px-2 py-1">Nível</th><th className="px-2 py-1">Mana</th><th className="px-2 py-1">Dado de AA</th></tr></thead>
          <tbody>
            {rows.map((x) => <tr key={x.level} className="border-t border-ink-700"><td className="px-2 py-1">{x.level}</td><td className="px-2 py-1">{x.max_mana ?? "—"}</td><td className="px-2 py-1">{x.aa_dice_count}d{x.aa_dice_sides}</td></tr>)}
            {last && <tr className="border-t border-gold-600/40"><td className="px-2 py-1 text-gold-300">0 (especial)</td><td className="px-2 py-1">{last.max_mana === null ? "—" : last.max_mana * 2}</td><td className="px-2 py-1">{last.aa_dice_count * 2}d{last.aa_dice_sides}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
