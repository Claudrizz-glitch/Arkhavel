import Link from "next/link";
import type { ReactNode } from "react";
import { Collapsible } from "./Collapsible";

export function Card({ title, children, className = "", actions, plain }: { title?: string; children: ReactNode; className?: string; actions?: ReactNode; plain?: boolean }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <div className="card-title flex items-center justify-between gap-2">
          <h2 className="!text-lg">{title}</h2>
          {actions}
        </div>
      )}
      {plain ? children : <Collapsible>{children}</Collapsible>}
    </section>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-md border border-dashed border-ink-600 p-6 text-center text-sm text-parch-500">{children}</p>;
}
const STATUS: Record<string, string> = {
  pendente: "border-amber-500 text-amber-300", ativa: "border-emerald-500 text-emerald-300",
  inativa: "border-parch-500 text-parch-300", morta: "border-wine-400 text-red-300",
  draft: "border-amber-500 text-amber-300", published: "border-emerald-500 text-emerald-300", archived: "border-parch-500 text-parch-300",
};
const STATUS_ICON: Record<string, string> = { pendente: "⏳", ativa: "●", inativa: "○", morta: "✝", draft: "✎", published: "✓", archived: "▣" };
const STATUS_LABEL: Record<string, string> = { draft: "Rascunho", published: "Publicado", archived: "Arquivado" };
export function StatusBadge({ status }: { status: string }) {
  return <span className={`badge ${STATUS[status] ?? ""}`}>{STATUS_ICON[status]} {STATUS_LABEL[status] ?? status[0].toUpperCase() + status.slice(1)}</span>;
}
/** Barra de recurso: não depende só de cor (mostra números e rótulo de estado). */
export function Bar({ label, current, max, tone, currentSlot }: { label: string; current: number | null; max: number | null; tone: "hp" | "mana"; currentSlot?: ReactNode }) {
  if (max === null || current === null) return <p className="text-sm text-parch-500">{label}: — <span className="text-xs">(a raça não possui)</span></p>;
  const pct = max === 0 ? 0 : Math.max(0, Math.min(100, (current / max) * 100));
  const low = pct <= 25;
  const fill = tone === "hp" ? "bg-wine-400" : "bg-arcane-500";
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-sm">
        <span className="text-parch-300">{label}</span>
        <span className="font-semibold tabular-nums">{currentSlot ?? current} / {max}{low && <span className="ml-2 badge border-wine-400 text-red-300">baixa</span>}</span>
      </div>
      <div className="h-3 overflow-hidden rounded bg-ink-900 ring-1 ring-ink-600" role="progressbar" aria-label={label} aria-valuenow={current} aria-valuemin={0} aria-valuemax={max}>
        <div className={`h-full ${fill} transition-all`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
export function PageTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <header className="mb-6">
      <h1 className="text-3xl">{children}</h1>
      {sub && <p className="mt-1 text-sm text-parch-500">{sub}</p>}
      <div className="divider" />
    </header>
  );
}

/** Um dado da ficha num quadrinho: rótulo em cima, valor embaixo. */
export function Stat({ label, note, wide, children }: { label: string; note?: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={`rounded-md border border-ink-700 bg-ink-900/40 px-3 py-2 ${wide ? "col-span-full" : ""}`}>
      <dt className="text-[0.65rem] uppercase tracking-wider text-parch-500">{label}</dt>
      <dd className={wide ? "text-sm" : "text-lg font-semibold tabular-nums"}>{children}</dd>
      {note && <dd className="text-xs text-parch-500">{note}</dd>}
    </div>
  );
}
