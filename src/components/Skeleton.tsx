/** Aparece na hora do clique, enquanto o servidor monta a página. */
export function Skeleton() {
  return (
    <div className="animate-pulse space-y-4" role="status" aria-label="Carregando">
      <div className="h-8 w-56 rounded bg-ink-700" />
      <div className="grid gap-4 md:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-32 rounded-lg bg-ink-800" />)}</div>
    </div>
  );
}
