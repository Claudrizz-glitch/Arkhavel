"use client";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

const GAP = 16; const ROW = 4;
/** Altura máxima considerada ao escolher a coluna (≈ card recolhido): assim, "Mostrar tudo" não troca os cards de coluna. */
const CAP = 520;
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Cards de alturas muito diferentes encaixados em colunas: cada um vai para a coluna mais curta, na ordem da lista,
 *  sem buracos entre eles e sem esticar nenhum. */
export function Masonry({ items, maxCols = 2 }: { items: { key: string; node: ReactNode }[]; maxCols?: 2 | 3 }) {
  const ref = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<{ cols: number; pos: Record<string, { col: number; row: number; span: number }> } | null>(null);
  const keys = items.map((i) => i.key).join("|");
  /** Depois que a pessoa usa algum card, cada um fica na coluna em que está: um formulário que cresce só empurra
   *  os de baixo, sem fazer nada pular para o lado. Mudar a lista ou a largura redistribui. */
  const frozen = useRef<{ sig: string; col: Record<string, number> }>({ sig: "", col: {} });
  const used = useRef(false);
  useIsoLayoutEffect(() => {
    const box = ref.current; if (!box) return;
    used.current = false;
    const onUse = () => { used.current = true; };
    box.addEventListener("pointerdown", onUse); box.addEventListener("keydown", onUse);
    const arrange = () => {
      const w = box.clientWidth;
      const cols = Math.min(maxCols, w >= 900 ? 3 : w >= 640 ? 2 : 1);
      const weight = Array<number>(cols).fill(0); const bottom = Array<number>(cols).fill(0);
      const pos: Record<string, { col: number; row: number; span: number }> = {};
      const sig = `${cols}|${keys}`;
      const keep = used.current && frozen.current.sig === sig;
      for (const el of Array.from(box.children) as HTMLElement[]) {
        const h = (el.firstElementChild as HTMLElement).offsetHeight;
        let c = 0; for (let i = 1; i < cols; i++) if (weight[i] < weight[c] - 8) c = i;
        if (keep) c = frozen.current.col[el.dataset.key!] ?? c;
        const span = Math.ceil((h + GAP) / ROW);
        pos[el.dataset.key!] = { col: c + 1, row: bottom[c] + 1, span };
        bottom[c] += span; weight[c] += Math.min(h, CAP) + GAP;
      }
      frozen.current = { sig, col: Object.fromEntries(Object.entries(pos).map(([k, p]) => [k, p.col - 1])) };
      setLayout({ cols, pos });
    };
    arrange();
    const ro = new ResizeObserver(arrange);
    ro.observe(box); for (const el of Array.from(box.children)) ro.observe(el.firstElementChild!);
    return () => { ro.disconnect(); box.removeEventListener("pointerdown", onUse); box.removeEventListener("keydown", onUse); };
  }, [keys, maxCols]);
  return (
    <div ref={ref} className={layout ? "grid" : `grid items-start gap-4 md:grid-cols-2 ${maxCols === 3 ? "lg:grid-cols-3" : ""}`}
      style={layout ? { gridTemplateColumns: `repeat(${layout.cols}, minmax(0, 1fr))`, gridAutoRows: ROW, columnGap: GAP, alignItems: "start" } : undefined}>
      {items.map((i) => {
        const p = layout?.pos[i.key];
        return <div key={i.key} data-key={i.key} className="min-w-0" style={p ? { gridColumn: p.col, gridRow: `${p.row} / span ${p.span}` } : undefined}><div className="flow-root">{i.node}</div></div>;
      })}
    </div>
  );
}
