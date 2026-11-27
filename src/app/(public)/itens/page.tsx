import { publicClient } from "@/lib/supabase/public";
import { Card, PageTitle } from "@/components/ui";
import { FilterList } from "@/components/FilterList";
import type { Item } from "@/lib/types";
import { describeItem, ITEM_KIND as KIND } from "@/lib/format";

export const metadata = { title: "Itens" };
export const revalidate = 60;

export default async function Itens() {
  const { data } = await publicClient().from("items").select("*").is("campaign_id", null).eq("status", "published").order("kind").order("name");
  const list = (data ?? []) as Item[];
  const options = Array.from(new Set(list.map((i) => i.kind))).map((k) => [k, KIND[k] ?? k] as [string, string]);
  const entries = list.map((i) => ({
    id: i.id, text: i.name, facets: { tipo: i.kind },
    node: (
      <Card title={i.name}>
        <p className="mb-1 text-xs"><span className="badge border-gold-600/50">{KIND[i.kind] ?? i.kind}</span></p>
        {describeItem(i).map((l) => <p key={l} className="text-sm">{l}</p>)}
        {i.description && <p className="mt-1 text-sm text-parch-300">{i.description}</p>}
      </Card>
    ),
  }));
  return (
    <>
      <PageTitle sub="“AA” é o dado de ataque básico do portador: 3AA = rola o AA 3 vezes e soma.">Equipamentos e itens arcanos</PageTitle>
      <FilterList entries={entries} groups={[{ key: "tipo", label: "Mostrar", options }]} placeholder="Pesquisar item…"
        empty="Nenhum item encontrado." gridClass="grid items-start gap-4 md:grid-cols-2 lg:grid-cols-3" />
    </>
  );
}
