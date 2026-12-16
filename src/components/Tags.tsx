import type { Blessing, Spell } from "@/lib/types";
import { tagClass, tagLabel, type Tag } from "@/lib/tags";

/** Tags livres criadas pelo Mestre (título, cor e texto). */
export function CustomTags({ tags }: { tags?: Tag[] | null }) {
  return <>{(tags ?? []).map((t, i) => <span key={i} className={`badge ${tagClass(t.color)}`}>{tagLabel(t)}</span>)}</>;
}

/** Tags só com o básico de valor FIXO (decisão do Mestre). O que escala ou varia fica explicado no texto. */
type Data = { range_text?: string; duration_text?: string; damage_text?: string; healing_text?: string };
function Common({ s }: { s: Data }) {
  return (
    <>
      {s.range_text && <span className="badge border-ink-600">Alcance {s.range_text}</span>}
      {s.duration_text && <span className="badge border-ink-600">Duração {s.duration_text}</span>}
      {s.damage_text && <span className="badge border-wine-400">Dano {s.damage_text}</span>}
      {s.healing_text && <span className="badge border-emerald-600/60">Cura/Proteção {s.healing_text}</span>}
    </>
  );
}

export function SpellTags({ s }: { s: Spell }) {
  return (
    <>
      {s.mana_cost !== null && <span className="badge border-arcane-500">Mana {s.mana_cost}</span>}
      {s.cost_step ? <span className="badge border-arcane-500">Mana variável</span> : null}
      {s.cd !== null && <span className="badge border-gold-600/60">CD {s.cd}</span>}
      <Common s={s} />
      {s.druidic && s.harmonic !== null && <span className="badge border-ink-600">{s.harmonic ? "Harmônico" : "Não harmônico"}</span>}
      <CustomTags tags={s.tags} />
    </>
  );
}

export function BlessingTags({ b }: { b: Blessing }) {
  if (!(b.uses_text || b.range_text || b.duration_text || b.damage_text || b.healing_text)) return null;
  return (
    <p className="mb-2 flex flex-wrap gap-2 text-xs">
      {b.uses_text && <span className="badge border-arcane-500 text-arcane-400">⏳ Recarga {b.uses_text}</span>}
      <Common s={b} />
    </p>
  );
}
