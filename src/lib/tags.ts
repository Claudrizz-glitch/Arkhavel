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
  itens: [{ title: "Arma", color: "wine" }, { title: "Armadura", color: "gold" }, { title: "Escudo", color: "gold" }, { title: "Dano", color: "wine" }, { title: "Mitigação", color: "gray" }, { title: "AA", color: "gold" },
    { title: "Penetração", color: "wine" }, { title: "Alcance", color: "gray" }, { title: "Consumível", color: "emerald" }],
  feiticos: [{ title: "Mana", color: "arcane" }, { title: "CD", color: "gold" }, { title: "Alcance", color: "gray" }, { title: "Duração", color: "gray" },
    { title: "Dano", color: "wine" }, { title: "Cura", color: "emerald" }],
};

export const cleanTags = (list: Tag[]): Tag[] => list.map((t) => ({ title: t.title.trim(), color: t.color || "gray", text: t.text.trim() })).filter((t) => t.title);
export const tagLabel = (t: Tag) => (t.text ? `${t.title} ${t.text}` : t.title);

export type TagDef = { scope?: string; title: string; parent: string | null; in_filter: boolean; color: string; sort_order: number };
type Opt = [string, string, string?];

/** Dados “NdM” de uma tag (Dano, Mitigação): preenchem as colunas que as funções do banco usam. */
export function diceFromTag(tags: Tag[], title: string): { count: number; sides: number } | null {
  const m = tags.find((t) => t.title.toLowerCase() === title.toLowerCase())?.text.match(/(\d+)\s*d\s*(\d+)/i);
  return m ? { count: Number(m[1]), sides: Number(m[2]) } : null;
}

/** Filtro por tags: só entram as marcadas como filtro (e os pais de subtags). Tags sem definição entram por padrão.
 *  `roots` são os tipos fixos da página (ex.: equipamento, pocao): uma tag pode ficar dentro de um deles. */
export function tagFilter(defs: TagDef[], used: string[], roots: string[] = []) {
  const by = new Map(defs.map((d) => [d.title, d]));
  const rootSet = new Set(roots);
  const wanted = used.filter((t) => by.get(t)?.in_filter ?? true);
  const chain = (t: string) => { const out: string[] = []; for (let p = by.get(t)?.parent ?? null, n = 0; p && n < 5; p = rootSet.has(p) ? null : by.get(p)?.parent ?? null, n++) out.push(p); return out; };
  const all = Array.from(new Set(wanted.flatMap((t) => [t, ...chain(t)]))).filter((t) => !rootSet.has(t));
  const order = (t: string) => by.get(t)?.sort_order ?? 999;
  const options: Opt[] = all.sort((a, b) => order(a) - order(b) || a.localeCompare(b, "pt-BR")).map((t) => [t, t, by.get(t)?.parent ?? undefined]);
  const known = new Set([...all, ...roots]);
  const facet = (tags: Tag[] | null | undefined): string[] => Array.from(new Set((tags ?? []).map((t) => t.title).flatMap((t) => [t, ...chain(t)]))).filter((t) => known.has(t));
  return { options, facet };
}
