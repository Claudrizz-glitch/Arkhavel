/** Os seis grupos de bênçãos, nomeados pelo tipo de build. No banco o grupo continua sendo I–VI (é o que as regras usam);
 *  o Mestre pode renomear pelo lápis em /bencaos (page_texts "bencaos.grupo_<n>"). */
export const GROUP_KEYS = ["I", "II", "III", "IV", "V", "VI"] as const;
export const GROUP_TITLES: Record<string, string> = {
  I: "Feitiçaria", II: "Ofensiva", III: "Suporte", IV: "Sorte e Sobrevivência", V: "Domínio", VI: "Anulação",
};
export const groupTextKey = (g: string) => `bencaos.grupo_${g}`;
/** Junta os nomes originais com os que o Mestre salvou. */
export function groupTitles(saved: { key: string; value: string }[] | null | undefined): Record<string, string> {
  const map = new Map((saved ?? []).map((r) => [r.key, r.value]));
  return Object.fromEntries(GROUP_KEYS.map((g) => [g, map.get(groupTextKey(g)) ?? GROUP_TITLES[g]]));
}
