import { Sigil } from "./Sigil";
import { SpellTags } from "./Tags";
import { ExtraFields } from "./edit/ExtraFields";
import type { Spell } from "@/lib/types";

/** O corpo do card de um feitiço: o mesmo no Arcanismo e na ficha. */
export function SpellBody({ s, symbol = true }: { s: Spell; symbol?: boolean }) {
  return (
    <div className="flex items-start gap-3">
      {symbol && <Sigil code={s.sigil} name={s.name} />}
      <div className="min-w-0 flex-1">
        <p className="mb-2 flex flex-wrap gap-2 text-xs">
          <SpellTags s={s} />
          {s.name === "Ruptura" && <span className="badge border-emerald-600/60">Especial: Druídas podem usar</span>}
          {s.passive && <span className="badge border-gold-600/60">Regra passiva (não conjurada)</span>}
        </p>
        <p className="whitespace-pre-line text-sm text-parch-300">{s.description}</p>
        <ExtraFields fields={s.extra_fields} />
        {s.restrictions && <p className="mt-2 text-xs text-parch-500"><b className="text-gold-300">Requisitos:</b> {s.restrictions}</p>}
        {typeof s.ritual === "string" && s.ritual && <p className="mt-1 text-xs text-parch-500"><b className="text-gold-300">Ritual de aprendizado:</b> {s.ritual}</p>}
      </div>
    </div>
  );
}
