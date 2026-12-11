import { publicClient } from "@/lib/supabase/public";
import { PageBlocks } from "@/components/PageBlocks";
import { ExtraFields } from "@/components/edit/ExtraFields";
import { AddBar, ItemControls } from "@/components/edit/ContentControls";
import { pageTexts } from "@/lib/page-texts";
import { Card, PageTitle } from "@/components/ui";
import { ItemText } from "@/components/ItemText";
import { MasterOmens } from "@/components/OmenTable";
import { FilterList, type FilterOption } from "@/components/FilterList";
import type { Item } from "@/lib/types";
import { describeItem, ITEM_GROUP, ITEM_GROUP_LABEL } from "@/lib/format";
import { CustomTags } from "@/components/Tags";
import { TagManager } from "@/components/edit/TagManager";
import { tagFilter, type TagDef } from "@/lib/tags";

export const metadata = { title: "Itens" };
export const revalidate = 60;

export default async function Itens() {
  const sb = publicClient();
  const [{ data }, { data: defRows }] = await Promise.all([
    sb.from("items").select("*").is("campaign_id", null).eq("status", "published").order("kind").order("name"),
    sb.from("tag_defs").select("*").eq("scope", "itens"),
  ]);
  const list = (data ?? []) as Item[];
  const text = await pageTexts("itens");
  const groupOf = (i: Item) => ITEM_GROUP[i.kind] ?? i.kind;
  // seções na ordem: Equipamentos, Poções, Itens arcanos e o restante
  const ORDER = ["equipamento", "pocao", "arcano", "material", "outro"];
  const used = Array.from(new Set(list.map(groupOf))).sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99));
  const options = used.map((k) => [k, ITEM_GROUP_LABEL[k] ?? k] as [string, string]);
  const tags = tagFilter((defRows ?? []) as TagDef[], Array.from(new Set(list.flatMap((i) => (i.tags ?? []).map((t) => t.title)))));
  const tagOptions: FilterOption[] = [...tags.options, ["", "(sem tag)"]];
  const entries = list.map((i) => ({
    id: i.id, text: i.name, section: groupOf(i), facets: { tipo: groupOf(i), tag: tags.facet(i.tags) },
    node: (
      <Card title={i.name} actions={<ItemControls kind="itens" id={i.id} name={i.name} />}>
        <p className="mb-1 flex flex-wrap gap-2 text-xs"><span className="badge border-gold-600/50">{ITEM_GROUP_LABEL[groupOf(i)] ?? i.kind}</span><CustomTags tags={i.tags} /></p>
        {describeItem(i).map((l) => <p key={l} className="text-sm">{l}</p>)}
        <ItemText text={i.description} />
        {i.properties?.mechanic === "baralho_arcano" && <MasterOmens itemId={i.id} />}
        <ExtraFields fields={i.extra_fields} />
      </Card>
    ),
  }));
  return (
    <>
      <PageTitle sub={text("subtitulo", "“AA” é o dado de ataque básico do portador: 3AA = rola o AA e multiplica por 3.", "subtítulo de Itens")}>{text("titulo", "Equipamentos e itens arcanos", "título de Itens")}</PageTitle>
      <AddBar options={[{ kind: "itens", label: "Novo item" }]} />
      <TagManager scope="itens" />
      <FilterList entries={entries} groups={[{ key: "tipo", label: "Mostrar", options }, ...(tags.options.length ? [{ key: "tag", label: "Tags", options: tagOptions }] : [])]}
        sections={options.map(([key, title]) => ({ key, title }))} placeholder="Pesquisar item…"
        empty="Nenhum item encontrado." masonry={3} />
      <PageBlocks page="itens" />
    </>
  );
}
