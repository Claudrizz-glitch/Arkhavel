/** Slots de feitiço (tabela do Mestre, 2026-12-27): 1 no nível 1, e +1 nos níveis 3, 5, 8, 13 e 21 (6 no nível 21). Espelha spell_slots() no banco. */
export const SLOT_LEVELS = [1, 3, 5, 8, 13, 21];
/** Humanos têm 1 slot a mais. */
export function spellSlots(level: number, race?: string | null): number {
  if (level <= 0) return Infinity; // nível 0 (os Arcanos): sem limite
  const lv = Math.max(1, Math.floor(level || 1));
  return SLOT_LEVELS.filter((l) => l <= lv).length + (race === "humano" ? 1 : 0);
}
/** Troca de slot: Teste de Feitos Mágicos de CD 15, mais 1 por troca simultânea além da primeira. */
export const swapCd = (count: number): number => 15 + Math.max(1, count || 1) - 1;
/** Recuo de uma troca que falhou: metade do custo base de Mana, em dano verdadeiro (para baixo). */
export const swapRecoil = (baseCost: number): number => Math.floor(Math.max(0, baseCost) / 2);
/** Feitiços que não ocupam slot: Ruptura, contratos gerais e os concedidos por item. */
export function spellExempt(s: { name: string; kind?: string }, note?: string): boolean {
  return s.kind === "contrato" || s.name === "Ruptura" || (note ?? "").startsWith("Concedido pelo ");
}

import { massForce } from "./attributes";
/** Itens arcanos em slots (contando implantados): 1 no nível 1, 2 no 5, 3 no 13 e 4 no 21. Espelha arcane_slots() no banco. */
export const arcaneSlots = (level: number): number => level <= 0 ? Infinity : 1 + [5, 13, 21].filter((l) => l <= Math.max(1, Math.floor(level || 1))).length;
/** Carga da mochila em kg: Força de Massa x 5 (decisão do Mestre). Retorna null para raça sem FM cadastrada. */
export function carryCapacity(raceSlug: string, level: number): number | null {
  const fm = massForce(raceSlug, level);
  return fm === null ? null : fm * 5;
}
/** Peso total (kg) dos itens da ficha: quantidade x properties.weight_kg (sem peso = 0). */
export const loadKg = (items: { quantity: number; item: { properties?: Record<string, unknown> | null } }[]): number =>
  Math.round(items.reduce((s, o) => s + o.quantity * (Number(o.item.properties?.weight_kg) || 0), 0) * 10) / 10;
