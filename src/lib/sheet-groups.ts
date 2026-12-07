import type { Sheet } from "./types";

/** Jogadores (inclui fichas de jogador reservadas com o Mestre), NPCs e Profanos (fichas privadas de raça profano). */
export function sheetGroups(sheets: Sheet[]) {
  const priv = (s: Sheet) => s.kind === "mestre" && !s.player_template;
  return [
    { key: "jogadores", title: "Jogadores", sheets: sheets.filter((s) => !priv(s)) },
    { key: "npcs", title: "NPCs", sheets: sheets.filter((s) => priv(s) && s.race_slug !== "profano") },
    { key: "profanos", title: "Profanos", sheets: sheets.filter((s) => priv(s) && s.race_slug === "profano") },
  ];
}
