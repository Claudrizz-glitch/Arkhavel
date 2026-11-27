import type { ExtraField } from "@/lib/types";

/** Campos livres criados pelo Mestre, exibidos no fim do card. */
export function ExtraFields({ fields }: { fields?: ExtraField[] | null }) {
  if (!fields?.length) return null;
  return (
    <dl className="mt-2 space-y-1 text-sm">
      {fields.map((f, i) => (
        <div key={i}>{f.label && <dt className="mr-1 inline font-semibold text-gold-300">{f.label}:</dt>}<dd className="inline whitespace-pre-line text-parch-300">{f.value}</dd></div>
      ))}
    </dl>
  );
}
/** Remove linhas totalmente vazias antes de gravar. */
export const cleanFields = (list: ExtraField[]) => list.map((f) => ({ label: f.label.trim(), value: f.value.trim() })).filter((f) => f.label || f.value);
