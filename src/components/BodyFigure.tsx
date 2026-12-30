import { useId, type ReactNode } from "react";
import { partState, PARTS, type PartId, type Wounds } from "@/domain/body";
import type { Sheet } from "@/lib/types";

// O Homem Vitruviano de Leonardo (domínio público): public/img/vitruvio.webp guarda só o traço, em branco sobre preto,
// e a cor entra por máscara. Os polígonos marcam cada parte sobre o desenho (o lado direito do personagem fica à esquerda).
const ART = { href: "/img/vitruvio.webp?v=3", x: 3.16, y: 3.16, width: 193.69, height: 193.69 };
const SHAPES: Record<PartId, string> = {
  cabeca: "M84.3 55.7L85.6 46.5L90.4 39.1L100.0 36.9L109.2 39.5L112.9 46.5L114.8 55.7L111.1 61.3L107.0 60.3L104.6 64.0L94.5 64.0L91.7 60.9L87.1 59.4Z",
  tronco: "M79.3 64.0L93.5 63.5L104.6 63.5L118.8 63.5L118.8 70.5L114.8 77.9L112.9 88.9L112.0 100.0L113.8 107.4L114.8 116.6L83.8 116.6L84.9 107.4L86.7 100.0L86.2 88.9L84.3 77.9L79.3 70.5Z",
  braco_d: "M79.7 63.5L61.3 64.6L38.2 64.2L38.2 71.4L61.3 73.1L81.6 73.3Z",
  mao_d: "M38.4 64.6L32.7 62.7L25.3 61.3L22.2 63.5L24.0 66.8L24.9 70.1L32.7 71.0L38.4 71.4Z",
  braco_e: "M118.4 63.5L138.7 65.7L162.3 64.6L162.3 72.0L138.7 73.1L116.6 73.8Z",
  mao_e: "M162.3 64.6L168.6 62.7L175.6 64.2L177.8 68.3L174.7 70.9L162.3 72.0Z",
  perna_d: "M83.8 116.6L98.9 116.6L98.5 125.8L96.7 138.7L96.3 153.5L94.5 164.6L94.8 173.8L97.0 188.9L90.4 190.4L88.6 177.5L84.9 160.9L83.4 144.3L84.3 129.5Z",
  perna_e: "M98.9 116.6L114.8 116.6L113.3 125.8L109.6 144.3L107.4 155.3L106.8 164.6L108.3 177.5L109.6 188.5L103.3 189.5L100.9 173.8L98.2 160.9L98.5 140.6L97.8 125.8Z",
  pe_d: "M90.4 188.9L97.2 188.5L101.5 193.2L100.9 195.9L90.8 195.9L89.3 192.6Z",
  pe_e: "M103.3 188.5L109.6 188.5L112.9 192.2L123.1 193.2L123.1 195.7L109.2 195.9L102.2 193.2Z",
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
export function BodyFigure({ sheet, className = "h-40 w-40", selected, onSelect, split = !!sheet.corpse }: { sheet: Sheet; className?: string; selected?: PartId; onSelect?: (p: PartId) => void;
  /** Colheita Sombria: a cabeça (abóbora) mostra a Vida; o resto, o que o corpo ainda aguenta. */ split?: boolean }) {
  const uid = useId();
  const { shared, hp, maxHp, wounds, v } = bodyNumbers(sheet);
  const trunk = partState(wounds, v, "tronco"); const real = pct(hp, maxHp); const life = split ? pct(trunk.left, trunk.cap) : real; const mana = shared ? 0 : pct(sheet.mana_current, sheet.max_mana);
  const states = PARTS.map((p) => {
    const s = partState(wounds, v, p.id); const pumpkin = p.id === "cabeca" && split;
    return { ...s, pumpkin, hurt: !pumpkin && !s.severed && s.left < s.cap };
  });
  // a cor do traço: a parte selecionada em dourado, a ferida em âmbar, a abóbora em laranja
  const tint = states.flatMap((s) => { const c = selected === s.id ? "#f6e7b0" : s.hurt ? "#f6b73c" : null; return c ? [{ id: s.id, c }] : []; });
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
        {split && (<>
          <clipPath id={`${uid}h`}><path d={SHAPES.cabeca} /></clipPath>
          <g clipPath={`url(#${uid}h)`}><rect width="200" height="70" fill="#6a6473" /><rect x="0" y={64 - 0.29 * real} width="200" height={0.29 * real} fill="#f08a24" /></g>
        </>)}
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
export function BodyStatus({ sheet, className, stacked, split = !!sheet.corpse, hp: hpSlot, mana: manaSlot, children, selected, onSelect }: {
  sheet: Sheet; className?: string; stacked?: boolean; split?: boolean; hp?: ReactNode; mana?: ReactNode; children?: ReactNode; selected?: PartId; onSelect?: (p: PartId) => void;
}) {
  const { shared, hp, maxHp, wounds, v } = bodyNumbers(sheet);
  const hurt = PARTS.map((p) => partState(wounds, v, p.id)).filter((s) => s.severed || s.left < s.cap);
  return (
    <div className={stacked ? "flex flex-col items-center gap-2 text-center" : "flex items-center gap-3"}>
      <BodyFigure sheet={sheet} className={className} selected={selected} onSelect={onSelect} split={split} />
      <div className={`min-w-0 space-y-1 text-sm ${stacked ? "w-full" : "flex-1"}`}>
        <div className={stacked ? "flex justify-center gap-5" : "space-y-1"}>
          <p><span className="text-red-300">{split ? "Abóbora" : shared ? "Vida e Mana" : "Vida"}</span> <b className="tabular-nums">{hpSlot ?? hp ?? "—"} / {maxHp ?? "—"}</b></p>
          {!shared && <p><span className="text-arcane-400">Mana</span> <b className="tabular-nums">{manaSlot ?? sheet.mana_current ?? "—"} / {sheet.max_mana ?? "—"}</b></p>}
        </div>
        {sheet.corpse && <p className="text-xs text-amber-300">Cadáver{sheet.corpse.nome ? ` de ${sheet.corpse.nome}` : ""} (V {sheet.corpse.v})</p>}
        {hurt.length > 0 && <ul className="text-xs text-amber-200">{hurt.map((s) => <li key={s.id}>{s.label}: {s.severed ? "decepada" : s.left === 0 ? (split && s.id === "tronco" ? "corpo inutilizado" : s.zero) : `${s.left}/${s.cap}`}</li>)}</ul>}
        {children}
      </div>
    </div>
  );
}
