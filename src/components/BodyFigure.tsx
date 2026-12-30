import { useId, type ReactNode } from "react";
import { partState, PARTS, type PartId, type Wounds } from "@/domain/body";
import type { Sheet } from "@/lib/types";

// Vista de frente: o lado esquerdo do personagem fica à direita de quem olha.
const SHAPES: Record<PartId, { x: number; y: number; w: number; h: number; r: number }> = {
  cabeca: { x: 47, y: 13, w: 26, h: 26, r: 13 }, tronco: { x: 46, y: 41, w: 28, h: 49, r: 7 },
  braco_d: { x: 34, y: 43, w: 10, h: 38, r: 5 }, braco_e: { x: 76, y: 43, w: 10, h: 38, r: 5 },
  mao_d: { x: 33.5, y: 82.5, w: 11, h: 11, r: 5.5 }, mao_e: { x: 75.5, y: 82.5, w: 11, h: 11, r: 5.5 },
  perna_d: { x: 47, y: 91.5, w: 12, h: 52, r: 5 }, perna_e: { x: 61, y: 91.5, w: 12, h: 52, r: 5 },
  pe_d: { x: 42, y: 145, w: 17, h: 9, r: 4 }, pe_e: { x: 61, y: 145, w: 17, h: 9, r: 4 },
};
const pct = (a: number | null, b: number | null) => (a === null || !b ? 0 : Math.max(0, Math.min(100, (a / b) * 100)));

/** De onde vêm Vida e Mana (o Forjado tem uma barra só) e de quem é o corpo desenhado (próprio ou cadáver). */
export function bodyNumbers(sheet: Sheet) {
  const shared = sheet.hp_current === null && sheet.mana_current !== null;
  const hp = shared ? sheet.mana_current : sheet.hp_current; const maxHp = shared ? sheet.max_mana : sheet.max_hp;
  const wounds: Wounds = sheet.corpse ? sheet.corpse.dano : sheet.body ?? {};
  return { shared, hp, maxHp, wounds, v: sheet.corpse ? sheet.corpse.v : maxHp ?? 0 };
}

/** O boneco: o vermelho é a Vida, o anel azul é a Mana; partes feridas escurecem e as decepadas ficam só no contorno. */
export function BodyFigure({ sheet, className = "h-40", selected, onSelect }: { sheet: Sheet; className?: string; selected?: PartId; onSelect?: (p: PartId) => void }) {
  const clip = useId();
  const { shared, hp, maxHp, wounds, v } = bodyNumbers(sheet);
  const life = pct(hp, maxHp); const mana = shared ? 0 : pct(sheet.mana_current, sheet.max_mana);
  const rect = (id: PartId, { key, ...props }: React.SVGProps<SVGRectElement> & { key?: string }) => { const s = SHAPES[id]; return <rect key={key} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r} {...props} />; };
  const alive = PARTS.filter((p) => !partState(wounds, v, p.id).severed);
  return (
    <svg viewBox="0 0 120 170" className={`${className} shrink-0`} role={onSelect ? "group" : "img"}
      aria-label={`Vida ${hp ?? "—"} de ${maxHp ?? "—"}${shared ? "" : `, Mana ${sheet.mana_current ?? "—"} de ${sheet.max_mana ?? "—"}`}`}>
      <ellipse cx="60" cy="84" rx="54" ry="80" fill="none" strokeWidth="3" className="stroke-ink-700" />
      {mana > 0 && <path d="M60 164 A54 80 0 1 1 60.01 164" fill="none" strokeWidth="3" strokeLinecap="round" pathLength={100} strokeDasharray={`${mana} 100`} className="stroke-arcane-500 transition-all" />}
      <defs><clipPath id={clip}>{alive.map((p) => rect(p.id, { key: p.id }))}</clipPath></defs>
      {alive.map((p) => <g key={p.id}>{rect(p.id, { className: "fill-ink-700" })}</g>)}
      <g clipPath={`url(#${clip})`}><rect x="0" y={154 - 1.41 * life} width="120" height={1.41 * life} className="fill-wine-400 transition-all" /></g>
      {PARTS.map((p) => {
        const s = partState(wounds, v, p.id); const hurt = 1 - s.left / s.cap;
        const pumpkin = p.id === "cabeca" && !!sheet.corpse;
        const title = `${s.label}: ${pumpkin ? "abóbora (só dano mágico)" : s.severed ? "decepada" : `${s.left}/${s.cap}`}`;
        return (
          <g key={p.id} onClick={onSelect ? () => onSelect(p.id) : undefined} className={onSelect ? "cursor-pointer outline-none focus-visible:outline-1" : undefined}
            {...(onSelect ? { role: "button", tabIndex: 0, "aria-label": title, "aria-pressed": selected === p.id, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(p.id); } } } : {})}>
            <title>{title}</title>
            {pumpkin && rect(p.id, { fill: "#e07b1f" })}
            {rect(p.id, {
              fill: s.severed || pumpkin ? "transparent" : "#000", fillOpacity: s.severed || pumpkin ? 1 : hurt * 0.75,
              stroke: selected === p.id ? "#f6e7b0" : s.severed ? "#f87171" : !pumpkin && hurt > 0 ? "#f6b73c" : "#6b6478",
              strokeWidth: selected === p.id ? 2.2 : hurt > 0 || s.severed ? 1.4 : 0.6, strokeDasharray: s.severed ? "3 2" : undefined,
            })}
          </g>
        );
      })}
    </svg>
  );
}

/** Boneco com os números ao lado (listas, combate e ficha). `hp` e `mana` permitem trocar o número por um campo editável. */
export function BodyStatus({ sheet, className, hp: hpSlot, mana: manaSlot, children, selected, onSelect }: {
  sheet: Sheet; className?: string; hp?: ReactNode; mana?: ReactNode; children?: ReactNode; selected?: PartId; onSelect?: (p: PartId) => void;
}) {
  const { shared, hp, maxHp, wounds, v } = bodyNumbers(sheet);
  const hurt = PARTS.map((p) => partState(wounds, v, p.id)).filter((s) => s.severed || s.left < s.cap);
  return (
    <div className="flex items-center gap-3">
      <BodyFigure sheet={sheet} className={className} selected={selected} onSelect={onSelect} />
      <div className="min-w-0 flex-1 space-y-1 text-sm">
        <p><span className="text-red-300">{shared ? "Vida e Mana" : "Vida"}</span> <b className="tabular-nums">{hpSlot ?? hp ?? "—"} / {maxHp ?? "—"}</b></p>
        {!shared && <p><span className="text-arcane-400">Mana</span> <b className="tabular-nums">{manaSlot ?? sheet.mana_current ?? "—"} / {sheet.max_mana ?? "—"}</b></p>}
        {sheet.corpse && <p className="text-xs text-amber-300">Cadáver{sheet.corpse.nome ? ` de ${sheet.corpse.nome}` : ""} (V {sheet.corpse.v})</p>}
        {hurt.length > 0 && <ul className="text-xs text-parch-500">{hurt.map((s) => <li key={s.id}>{s.label}: {s.severed ? "decepada" : s.left === 0 ? s.zero : `${s.left}/${s.cap}`}</li>)}</ul>}
        {children}
      </div>
    </div>
  );
}
