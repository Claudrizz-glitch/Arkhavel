/** Tags livres de itens e feitiços: título, cor e texto, criadas pelo Mestre. */
export type Tag = { title: string; color: string; text: string };

/** Cores disponíveis (as classes aparecem por extenso para o Tailwind gerá-las). */
export const TAG_COLORS: Record<string, { label: string; cls: string }> = {
  gold: { label: "Dourado", cls: "border-gold-600/60" },
  arcane: { label: "Arcano", cls: "border-arcane-500" },
  wine: { label: "Vinho", cls: "border-wine-400" },
  emerald: { label: "Verde", cls: "border-emerald-600/60" },
  gray: { label: "Cinza", cls: "border-ink-600" },
};
export const tagClass = (color: string) => TAG_COLORS[color]?.cls ?? TAG_COLORS.gray.cls;

/** Tags padrão para criação rápida (o Mestre só preenche o texto). */
export const TAG_PRESETS: Record<string, { title: string; color: string }[]> = {
  itens: [{ title: "Arma", color: "wine" }, { title: "Armadura", color: "gold" }, { title: "Escudo", color: "gold" }, { title: "AA", color: "gold" },
    { title: "Penetração", color: "wine" }, { title: "Alcance", color: "gray" }, { title: "Consumível", color: "emerald" }],
  feiticos: [{ title: "Mana", color: "arcane" }, { title: "CD", color: "gold" }, { title: "Alcance", color: "gray" }, { title: "Duração", color: "gray" },
    { title: "Dano", color: "wine" }, { title: "Cura", color: "emerald" }],
};

export const cleanTags = (list: Tag[]): Tag[] => list.map((t) => ({ title: t.title.trim(), color: t.color || "gray", text: t.text.trim() })).filter((t) => t.title);
export const tagLabel = (t: Tag) => (t.text ? `${t.title} ${t.text}` : t.title);

/** Dano máximo de um texto como “1d10 + 1d20” (soma dos dados no máximo). Sem dados, devolve null. */
export function maxDamage(text: string | null | undefined): number | null {
  if (!text) return null;
  const dice = [...text.matchAll(/(\d+)\s*d\s*(\d+)/gi)];
  return dice.length ? dice.reduce((s, m) => s + Number(m[1]) * Number(m[2]), 0) : null;
}
