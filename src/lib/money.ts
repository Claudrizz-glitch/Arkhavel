export type Money = Partial<Record<"ouro" | "prata" | "bronze" | "grama", number>>;

const UNITS = [
  { key: "ouro", label: "Ouro", one: "ouro", many: "ouros" },
  { key: "prata", label: "Prata", one: "prata", many: "pratas" },
  { key: "bronze", label: "Bronze", one: "bronze", many: "bronzes" },
  { key: "grama", label: "Bronze em gramas", one: "g de bronze", many: "g de bronze" },
] as const;

export const MONEY_UNITS = UNITS;

/** Só as unidades com valor; vazio quando tudo está zerado. */
export function formatMoney(m: Money | null | undefined): string {
  return UNITS.filter((u) => Number(m?.[u.key] ?? 0) > 0)
    .map((u) => { const n = Number(m![u.key]); return `${n} ${n === 1 ? u.one : u.many}`; })
    .join(" · ");
}
