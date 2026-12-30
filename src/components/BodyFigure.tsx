import { useId, type ReactNode } from "react";
import { partState, PARTS, type PartId, type Wounds } from "@/domain/body";
import type { Sheet } from "@/lib/types";

// O Homem Vitruviano de Leonardo (domínio público): public/img/vitruvio.webp guarda só o traço, em branco sobre preto,
// e a cor entra por máscara. Os polígonos marcam cada parte sobre o desenho (o lado direito do personagem fica à esquerda).
const ART = { href: "/img/vitruvio.webp", x: 1.75, y: 1.75, width: 196.5, height: 196.5 };
const SHAPES: Record<PartId, string> = {
  cabeca: "M89.2 39.2L99.5 36.8L110.1 39.7L113.5 49.1L112.8 58.5L108.9 63.6L104.6 59.7L94.7 59.7L90.9 63.6L86.2 58.5L85.5 49.1Z",
  tronco: "M79 63.6L90.1 61.9L94.7 59.7L104.6 59.7L108.9 61.9L119.6 63.6L118.6 73.9L114.9 79.8L111.8 93.5L112.5 105.5L112.5 116.1L85 116.1L85.5 105.5L87.9 93.5L85.5 79.8L80.7 73.9Z",
  braco_d: "M80.4 63.6L60.2 64.8L38 64.5L38 71.6L60.2 73.9L81 74.7Z",
  mao_d: "M38.3 64.5L28.6 60.7L21.6 63.1L21.6 69.2L28.6 71.6L38.3 71.6Z",
  braco_e: "M119 63.6L138.8 65.1L161.9 64.5L161.9 72L138.8 74.7L118.3 74.7Z",
  mao_e: "M161.5 64.5L168.7 61.4L177.7 63.1L177.7 69.2L170.4 72.1L161.5 72Z",
  perna_d: "M85 116.1L100.2 116.1L100.2 124.3L99 134.5L97.8 146.5L98.1 156.7L96.1 168.7L96.8 185.4L89.9 186.8L87.9 172.1L84.1 156.7L85.5 139.6L84.5 126Z",
  perna_e: "M100.2 116.1L112.5 116.1L113.2 126L111.8 139.6L108 155L107.7 168.7L109.1 186.1L102.2 186.8L99.8 170.4L98.1 156.7L99.1 143.1L98.3 132.8L100.2 124.3Z",
  pe_d: "M89.9 185.1L97.1 185.1L102.2 192.9L100.9 195.3L91.3 195.3L88.9 190Z",
  pe_e: "M102.2 185.1L109.1 185.1L111.8 189.5L123.8 191.2L123.8 194.3L106.3 194.3L101.5 190.9Z",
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
