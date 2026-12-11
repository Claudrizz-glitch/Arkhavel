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

export const metadata = { title: "Itens" };
export const revalidate = 60;

export default async function Itens() {
  const { data } = await publicClient().from("items").select("*").is("campaign_id", null).eq("status", "published").order("kind").order("name");
  const list = (data ?? []) as Item[];
  const text = await pageTexts("itens");
  const groupOf = (i: Item) => ITEM_GROUP[i.kind] ?? i.kind;
  const options = Array.from(new Set(list.map(groupOf))).map((k) => [k, ITEM_GROUP_LABEL[k] ?? k] as [string, string]);
  const tagTitles = Array.from(new Set(list.flatMap((i) => (i.tags ?? []).map((t) => t.title)))).sort((a, b) => a.localeCompare(b, "pt-BR"));
  const tagOptions: [string, string][] = [...tagTitles.map((t) => [t, t] as [string, string]), ["", "(sem tag)"]];
  const entries = list.map((i) => ({
    id: i.id, text: i.name, facets: { tipo: groupOf(i), tag: i.tags?.length ? i.tags.map((t) => t.title) : [""] },
    sort: { dano: i.damage_dice_count && i.damage_dice_sides ? i.damage_dice_count * i.damage_dice_sides : null, nome: i.name },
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
      <FilterList entries={entries} groups={[{ key: "tipo", label: "Mostrar", options }, ...(tagTitles.length ? [{ key: "tag", label: "Tags", options: tagOptions }] : [])]}
        sorts={[{ key: "dano", label: "Dano máximo (dados)" }, { key: "nome", label: "Nome" }]} placeholder="Pesquisar item…"
        empty="Nenhum item encontrado." masonry={3} />
      <PageBlocks page="itens" />
    </>
  );
}
