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

export type TagDef = { scope?: string; title: string; parent: string | null; in_filter: boolean; color: string; sort_order: number; builtin?: string | null };
type Opt = [string, string, string?];

/** Dados “NdM” de uma tag (Dano, Mitigação): preenchem as colunas que as funções do banco usam. */
export function diceFromTag(tags: Tag[], title: string): { count: number; sides: number } | null {
  const m = tags.find((t) => t.title.toLowerCase() === title.toLowerCase())?.text.match(/(\d+)\s*d\s*(\d+)/i);
  return m ? { count: Number(m[1]), sides: Number(m[2]) } : null;
}

/** Barra “Mostrar” e seções a partir das definições de tag.
 *  - Tag principal (sem tag maior) = seção da página: os cards que a têm passam para ela.
 *  - Subtag (com tag maior) só entra no filtro, dentro do grupo.
 *  - `builtins` são as seções que o código já conhece (chave, nome padrão); o Mestre pode renomeá-las, recolori-las e mexer nelas como as outras.
 *  Tag sem definição fica fora da barra até o Mestre adicioná-la. */
export function tagLayout(defs: TagDef[], builtins: [string, string, string?][]) {
  const byTitle = new Map(defs.map((d) => [d.title, d]));
  const byKey = new Map(defs.filter((d) => d.builtin).map((d) => [d.builtin as string, d]));
  const keyOf = (d: TagDef) => d.builtin ?? d.title;
  const up = (d: TagDef) => (d.parent ? byTitle.get(d.parent) ?? byKey.get(d.parent) ?? null : null);
  const bKeys = new Set(builtins.map(([k]) => k));
  const ord = (d?: TagDef) => d?.sort_order ?? 900;
  const titleOf = (k: string) => byKey.get(k)?.title ?? builtins.find(([b]) => b === k)?.[1] ?? k;
  const custom = defs.filter((d) => !d.builtin && !d.parent && d.in_filter).sort((a, b) => ord(a) - ord(b));
  const sections = [
    ...builtins.filter(([k, , p]) => !k.startsWith("dim:") && (byKey.has(k) ? !byKey.get(k)?.parent : !p)).map(([k], i) => ({ key: k, title: titleOf(k), o: byKey.has(k) ? ord(byKey.get(k)) : 900 + i })),
    ...custom.map((d) => ({ key: d.title, title: d.title, o: ord(d) })),
  ].sort((a, b) => a.o - b.o).map(({ key, title }) => ({ key, title }));
  const inBar = defs.filter((d) => d.in_filter && (!d.builtin || bKeys.has(d.builtin)));
  const loose = builtins.filter(([k]) => !byKey.has(k)).map(([k, l, p], i) => ({ key: k, label: l, o: 900 + i, parent: p }));
  const keys = new Set([...inBar.map(keyOf), ...loose.map((l) => l.key)]);
  const options: Opt[] = [...inBar.map((d) => ({ key: keyOf(d), label: d.title, o: ord(d), p: up(d) })), ...loose.map((l) => ({ key: l.key, label: l.label, o: l.o, p: l.parent ? ({ title: l.parent, parent: null, in_filter: true, color: "gray", sort_order: 0, builtin: l.parent } as TagDef) : null }))]
    .sort((a, b) => a.o - b.o).map((x) => [x.key, x.label, x.p && keys.has(keyOf(x.p)) ? keyOf(x.p) : undefined]);
  const sectionOf = (base: string, tags: Tag[] | null | undefined) => { const t = new Set((tags ?? []).map((x) => x.title)); return custom.find((d) => t.has(d.title))?.title ?? base; };
  const chain = (d: TagDef) => { const out = [keyOf(d)]; let p = up(d); for (let n = 0; p && n < 5; n++, p = up(p)) out.push(keyOf(p)); return out; };
  const facet = (base: string, tags: Tag[] | null | undefined): string[] => {
    const sec = sectionOf(base, tags);
    return Array.from(new Set([sec, ...(tags ?? []).flatMap((t) => { const d = byTitle.get(t.title); return d ? chain(d) : []; })])).filter((k) => k === sec || keys.has(k));
  };
  const visibleOptions = (present: Set<string>) => options.filter(([k]) => !bKeys.has(k) || present.has(k));
  return { sections, options, sectionOf, facet, titleOf, visibleOptions, hasDef: (k: string) => byKey.has(k) };
}
