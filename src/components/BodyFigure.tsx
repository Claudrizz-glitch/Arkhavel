import { useId, type ReactNode } from "react";
import { partState, PARTS, type PartId, type Wounds } from "@/domain/body";
import type { Sheet } from "@/lib/types";

// O Homem Vitruviano de Leonardo (domínio público): public/img/vitruvio.webp guarda só o traço, em branco sobre preto,
// e a cor entra por máscara. Os polígonos marcam cada parte sobre o desenho (o lado direito do personagem fica à esquerda).
const ART = { href: "/img/vitruvio.webp?v=2", x: 3.61, y: 3.61, width: 192.78, height: 192.78 };
const SHAPES: Record<PartId, string> = {
  cabeca: "M86.1 40.4L91.7 36.4L100.6 35.4L108.5 38.4L113.1 45.3L114.5 55.3L109.9 59.3L107.6 63.6L102.6 62.8L96.6 62.8L92.6 63.6L86.7 57.3L85.3 48.3Z",
  tronco: "M79.3 62.8L88.7 61.6L92.6 61.6L96.6 62.8L102.6 62.8L107.6 62.4L119.5 62.2L118.5 71.2L114.5 76.7L113.1 85.1L112.3 95.0L113.1 103.0L112.7 114.9L84.9 114.9L84.7 108.9L86.7 99.0L88.5 91.1L87.3 79.1L80.7 72.2Z",
  braco_d: "M80.1 62.8L59.9 64.0L37.6 63.2L37.6 70.6L59.9 71.8L81.3 72.2Z",
  mao_d: "M37.8 63.4L30.0 60.4L20.7 62.0L20.9 69.2L28.1 70.0L37.8 70.6Z",
  braco_e: "M119.1 61.6L139.4 64.2L163.6 63.2L163.6 70.6L139.4 71.2L117.9 72.4Z",
  mao_e: "M163.4 63.4L170.2 60.4L179.1 61.8L179.9 69.2L172.1 70.2L163.4 70.6Z",
  perna_d: "M84.9 114.9L99.2 114.9L99.2 123.3L98.2 132.4L96.6 141.1L96.2 154.7L94.8 165.6L95.8 186.9L90.9 187.6L88.7 172.5L84.1 154.7L85.3 140.7L84.1 124.8Z",
  perna_e: "M99.2 114.9L112.7 114.9L113.7 122.9L109.7 142.7L107.9 154.7L108.3 165.6L109.7 185.5L103.2 186.5L100.0 168.6L97.2 154.7L97.0 140.7L98.2 128.8L99.2 122.9Z",
  pe_d: "M90.7 186.5L96.0 186.5L101.6 190.8L100.8 194.0L90.7 194.0L89.5 189.4Z",
  pe_e: "M102.8 185.5L109.1 185.5L112.7 189.2L125.4 190.4L125.4 193.8L107.6 194.2L101.6 190.0Z",
};
const pct = (a: number | null, b: number | null) => (a === null || !b ? 0 : Math.max(0, Math.min(100, (a / b) * 100)));

/** De onde vêm Vida e Mana (o Forjado tem uma barra só) e de quem é o corpo desenhado (próprio ou cadáver). */
export function bodyNumbers(sheet: Sheet) {
  const shared = sheet.hp_current === null && sheet.mana_current !== null;
  const hp = shared ? sheet.mana_current : sheet.hp_current; const maxHp = shared ? sheet.max_mana : sheet.max_hp;
  const wounds: Wounds = sheet.corpse ? sheet.corpse.dano : sheet.body ?? {};
  return { shared, hp, maxHp, wounds, v: sheet.corpse ? sheet.corpse.v : maxHp ?? 0 };
}

/** O boneco: a cor do traço é a Vida (de baixo para cima), o círculo é a Mana; parte ferida fica âmbar e a decepada some, só tracejada. */
export function BodyFigure({ sheet, className = "h-40 w-40", selected, onSelect }: { sheet: Sheet; className?: string; selected?: PartId; onSelect?: (p: PartId) => void }) {
  const uid = useId();
  const { shared, hp, maxHp, wounds, v } = bodyNumbers(sheet);
  const life = pct(hp, maxHp); const mana = shared ? 0 : pct(sheet.mana_current, sheet.max_mana);
  const states = PARTS.map((p) => {
    const s = partState(wounds, v, p.id); const pumpkin = p.id === "cabeca" && !!sheet.corpse;
    return { ...s, pumpkin, hurt: !pumpkin && !s.severed && s.left < s.cap };
  });
  // a cor do traço: a parte selecionada em dourado, a ferida em âmbar, a abóbora em laranja
  const tint = states.flatMap((s) => { const c = selected === s.id ? "#f6e7b0" : s.pumpkin ? "#f08a24" : s.hurt ? "#f6b73c" : null; return c ? [{ id: s.id, c }] : []; });
  return (
    <svg viewBox="0 0 200 200" className={`${className} shrink-0`} role={onSelect ? "group" : "img"} fill="none"
      aria-label={`Vida ${hp ?? "—"} de ${maxHp ?? "—"}${shared ? "" : `, Mana ${sheet.mana_current ?? "—"} de ${sheet.max_mana ?? "—"}`}`}>
      <mask id={uid} maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
        <image {...ART} />
        {states.filter((s) => s.severed).map((s) => <path key={s.id} d={SHAPES[s.id]} fill="#000" stroke="#000" strokeWidth="2.5" />)}
      </mask>
      <circle cx="100" cy="100" r="95" strokeWidth="1" className="stroke-ink-600" />
      {mana > 0 && <circle cx="100" cy="100" r="95" strokeWidth="2" strokeLinecap="round" pathLength={100} strokeDasharray={`${mana} 100`} transform="rotate(90 100 100)" className="stroke-arcane-500 transition-all" />}
      <g mask={`url(#${uid})`}>
        <rect width="200" height="200" fill="#6a6473" />
        {/* a Vida sobe dos pés (y 195) até o alto da cabeça (y 37) */}
        <rect x="0" y={195 - 1.58 * life} width="200" height={1.58 * life + 5 * Number(life > 0)} fill="#e0606f" className="transition-all" />
        {tint.map((t) => <path key={t.id} d={SHAPES[t.id]} fill={t.c} />)}
      </g>
      {states.map((s) => {
        const title = `${s.label}: ${s.pumpkin ? "abóbora (só dano mágico)" : s.severed ? "decepada" : `${s.left}/${s.cap}`}`;
        return (
          <g key={s.id} onClick={onSelect ? () => onSelect(s.id) : undefined} className={onSelect ? "cursor-pointer outline-none" : undefined}
            {...(onSelect ? { role: "button", tabIndex: 0, "aria-label": title, "aria-pressed": selected === s.id, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(s.id); } } } : {})}>
            <title>{title}</title>
            {/* invisível, deixa a parte inteira clicável; a decepada ganha o tracejado */}
            <path d={SHAPES[s.id]} pointerEvents="all" fill="transparent" stroke={s.severed ? (selected === s.id ? "#f6e7b0" : "#8d8599") : "none"} strokeWidth="0.8" strokeDasharray="2 2.5" />
          </g>
        );
      })}
    </svg>
  );
}

/** Boneco com os números: ao lado (listas e combate) ou embaixo (`stacked`, na ficha). `hp` e `mana` permitem trocar o número por um campo editável. */
export function BodyStatus({ sheet, className, stacked, hp: hpSlot, mana: manaSlot, children, selected, onSelect }: {
  sheet: Sheet; className?: string; stacked?: boolean; hp?: ReactNode; mana?: ReactNode; children?: ReactNode; selected?: PartId; onSelect?: (p: PartId) => void;
}) {
  const { shared, hp, maxHp, wounds, v } = bodyNumbers(sheet);
  const hurt = PARTS.map((p) => partState(wounds, v, p.id)).filter((s) => s.severed || s.left < s.cap);
  return (
    <div className={stacked ? "flex flex-col items-center gap-2 text-center" : "flex items-center gap-3"}>
      <BodyFigure sheet={sheet} className={className} selected={selected} onSelect={onSelect} />
      <div className={`min-w-0 space-y-1 text-sm ${stacked ? "w-full" : "flex-1"}`}>
        <div className={stacked ? "flex justify-center gap-5" : "space-y-1"}>
          <p><span className="text-red-300">{shared ? "Vida e Mana" : "Vida"}</span> <b className="tabular-nums">{hpSlot ?? hp ?? "—"} / {maxHp ?? "—"}</b></p>
          {!shared && <p><span className="text-arcane-400">Mana</span> <b className="tabular-nums">{manaSlot ?? sheet.mana_current ?? "—"} / {sheet.max_mana ?? "—"}</b></p>}
        </div>
        {sheet.corpse && <p className="text-xs text-amber-300">Cadáver{sheet.corpse.nome ? ` de ${sheet.corpse.nome}` : ""} (V {sheet.corpse.v})</p>}
        {hurt.length > 0 && <ul className="text-xs text-amber-200">{hurt.map((s) => <li key={s.id}>{s.label}: {s.severed ? "decepada" : s.left === 0 ? s.zero : `${s.left}/${s.cap}`}</li>)}</ul>}
        {children}
      </div>
    </div>
  );
}
