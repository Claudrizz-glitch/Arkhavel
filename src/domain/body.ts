/** Partes do corpo (regra "Ferimentos e Sangramento"). `frac` é o quanto a parte aguenta da Vida máxima. */
export const PARTS = [
  { id: "cabeca", label: "Cabeça", frac: 0.5, zero: "morte" },
  { id: "tronco", label: "Tronco", frac: 1, zero: "morte" },
  { id: "braco_e", label: "Braço esquerdo", frac: 0.3, zero: "não usa o braço" },
  { id: "braco_d", label: "Braço direito", frac: 0.3, zero: "não usa o braço" },
  { id: "mao_e", label: "Mão esquerda", frac: 0.15, zero: "não segura nada" },
  { id: "mao_d", label: "Mão direita", frac: 0.15, zero: "não segura nada" },
  { id: "perna_e", label: "Perna esquerda", frac: 0.4, zero: "metade da velocidade" },
  { id: "perna_d", label: "Perna direita", frac: 0.4, zero: "metade da velocidade" },
  { id: "pe_e", label: "Pé esquerdo", frac: 0.15, zero: "metade da velocidade" },
  { id: "pe_d", label: "Pé direito", frac: 0.15, zero: "metade da velocidade" },
] as const;
export type PartId = (typeof PARTS)[number]["id"];
export type Wounds = Partial<Record<PartId, number>> & { sev?: PartId[] };
export type Corpse = { nome: string; v: number; dano: Wounds };

export const partCapacity = (v: number, frac: number) => Math.max(1, Math.floor(v * frac));

export function partState(wounds: Wounds, v: number, id: PartId) {
  const p = PARTS.find((x) => x.id === id)!;
  const cap = partCapacity(v, p.frac);
  const left = Math.max(0, cap - (wounds[id] ?? 0));
  return { ...p, cap, left, severed: !!wounds.sev?.includes(id) };
}
