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
import { describeItem, ITEM_KIND as KIND } from "@/lib/format";

export const metadata = { title: "Itens" };
export const revalidate = 60;

export default async function Itens() {
  const { data } = await publicClient().from("items").select("*").is("campaign_id", null).eq("status", "published").order("kind").order("name");
  const list = (data ?? []) as Item[];
  const text = await pageTexts("itens");
  const options = Array.from(new Set(list.map((i) => i.kind))).map((k) => [k, KIND[k] ?? k] as [string, string]);
  const entries = list.map((i) => ({
    id: i.id, text: i.name, facets: { tipo: i.kind },
    node: (
      <Card title={i.name} actions={<ItemControls kind="itens" id={i.id} name={i.name} />}>
        <p className="mb-1 text-xs"><span className="badge border-gold-600/50">{KIND[i.kind] ?? i.kind}</span></p>
        {describeItem(i).map((l) => <p key={l} className="text-sm">{l}</p>)}
        <ItemText text={i.description} />
        {i.properties?.mechanic === "baralho_arcano" && <MasterOmens itemId={i.id} />}
        <ExtraFields fields={i.extra_fields} />
      </Card>
    ),
  }));
  return (
    <>
      <PageTitle sub={text("subtitulo", "“AA” é o dado de ataque básico do portador: 3AA = rola o AA 3 vezes e soma.", "subtítulo de Itens")}>{text("titulo", "Equipamentos e itens arcanos", "título de Itens")}</PageTitle>
      <AddBar options={[{ kind: "itens", label: "Novo item" }]} />
      <FilterList entries={entries} groups={[{ key: "tipo", label: "Mostrar", options }]} placeholder="Pesquisar item…"
        empty="Nenhum item encontrado." masonry={3} />
      <PageBlocks page="itens" />
    </>
  );
}
