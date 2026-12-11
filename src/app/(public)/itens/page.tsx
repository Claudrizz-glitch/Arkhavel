import { publicClient } from "@/lib/supabase/public";
import { PageBlocks } from "@/components/PageBlocks";
import { ExtraFields } from "@/components/edit/ExtraFields";
import { AddBar, ItemControls } from "@/components/edit/ContentControls";
import { pageTexts } from "@/lib/page-texts";
import { Card, PageTitle } from "@/components/ui";
import { ItemText } from "@/components/ItemText";
import { MasterOmens } from "@/components/OmenTable";
import { FilterList } from "@/components/FilterList";
import type { Item } from "@/lib/types";
import { describeItem, ITEM_GROUP, ITEM_GROUP_LABEL } from "@/lib/format";
import { CustomTags } from "@/components/Tags";
import { TagManager } from "@/components/edit/TagManager";
import { tagLayout, type TagDef } from "@/lib/tags";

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
  const layout = tagLayout((defRows ?? []) as TagDef[], used.map((k) => [k, ITEM_GROUP_LABEL[k] ?? k] as [string, string]));
  const entries = list.map((i) => ({
    id: i.id, text: i.name, section: layout.sectionOf(groupOf(i), i.tags), facets: { tipo: layout.facet(groupOf(i), i.tags) },
    node: (
      <Card title={i.name} actions={<ItemControls kind="itens" id={i.id} name={i.name} />}>
        <p className="mb-1 flex flex-wrap gap-2 text-xs"><span className="badge border-gold-600/50">{layout.titleOf(groupOf(i))}</span><CustomTags tags={i.tags} /></p>
        {describeItem(i).map((l) => <p key={l} className="text-sm">{l}</p>)}
        <ItemText text={i.description} />
        {i.properties?.mechanic === "baralho_arcano" && <MasterOmens itemId={i.id} />}
        <ExtraFields fields={i.extra_fields} />
      </Card>
    ),
  }));
  return (
    <>
      <FilterList header={<>
      <PageTitle sub={text("subtitulo", "“AA” é o dado de ataque básico do portador: 3AA = rola o AA e multiplica por 3.", "subtítulo de Itens")}>{text("titulo", "Equipamentos e itens arcanos", "título de Itens")}</PageTitle>
        <AddBar options={[{ kind: "itens", label: "Novo item" }]} />
        <TagManager scope="itens" builtins={used.map((k) => [k, ITEM_GROUP_LABEL[k] ?? k] as [string, string])} />
      </>} entries={entries} groups={[{ key: "tipo", label: "Categoria", options: layout.options }]}
        sections={layout.sections} placeholder="Pesquisar item…"
        empty="Nenhum item encontrado." masonry={3} />
      <PageBlocks page="itens" />
    </>
  );
}
