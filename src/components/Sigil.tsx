/** Símbolo do feitiço: quatro pontos e seis retas; `code` diz quais retas estão ligadas (spells.sigil). */
const P = { A: [20, 5], B: [35, 20], C: [20, 35], D: [5, 20] } as const;
const EDGES = [
  ["A", "B", "#2dd4bf"], ["B", "C", "#38bdf8"], ["C", "D", "#2dd4bf"],
  ["D", "A", "#38bdf8"], ["A", "C", "#a78bfa"], ["B", "D", "#f472b6"],
] as const;

export function Sigil({ code, name }: { code?: number | null; name: string }) {
  if (!code) return null;
  const on = EDGES.filter((_, i) => code & (1 << i));
  return (
    <svg viewBox="0 0 40 40" role="img" aria-label={`Símbolo de ${name}: retas ${on.map(([a, b]) => a + b).join(", ")}`} className="h-16 w-16 shrink-0 rounded-md border border-ink-600 bg-ink-900/60">
      {on.map(([a, b, c]) => <line key={a + b} x1={P[a][0]} y1={P[a][1]} x2={P[b][0]} y2={P[b][1]} stroke={c} strokeWidth="2" strokeLinecap="round" />)}
      {Object.values(P).map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" fill="#e9f1f5" />)}
    </svg>
  );
}
