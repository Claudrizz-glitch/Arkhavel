export type LooseItem = { id: string; nome: string; qtd: number; kg: number };

/** Peso dos itens soltos: kg por unidade × quantidade. */
export const looseKg = (items: LooseItem[] | null | undefined): number =>
  Math.round((items ?? []).reduce((s, i) => s + Number(i.kg || 0) * Number(i.qtd || 0), 0) * 100) / 100;
