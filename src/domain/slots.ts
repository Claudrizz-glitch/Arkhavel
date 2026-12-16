/** Slots de feitiço (decisão do Mestre, 2026-12-15): 3 no nível 1, e +1 nos níveis 3, 5, 8, 13 e 21 (8 no nível 21). Espelha spell_slots() no banco. */
export const SLOT_LEVELS = [1, 3, 5, 8, 13, 21];
export function spellSlots(level: number): number {
  const lv = Math.max(1, Math.floor(level || 1));
  return 2 + SLOT_LEVELS.filter((l) => l <= lv).length;
}
/** Troca de slot: Teste de Feitos Mágicos de CD 15, mais 1 por troca já feita desde o último repouso. */
export const swapCd = (swaps: number): number => 15 + Math.max(0, swaps);
/** Recuo de uma troca que falhou: metade do custo base de Mana, em dano verdadeiro (para baixo). */
export const swapRecoil = (baseCost: number): number => Math.floor(Math.max(0, baseCost) / 2);
/** Feitiços que não ocupam slot: Ruptura, contratos gerais e os concedidos por item. */
export function spellExempt(s: { name: string; kind?: string }, note?: string): boolean {
  return s.kind === "contrato" || s.name === "Ruptura" || (note ?? "").startsWith("Concedido pelo ");
}
