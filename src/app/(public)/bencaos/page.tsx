import { publicClient } from "@/lib/supabase/public";
import { Card, PageTitle } from "@/components/ui";
import { FilterList } from "@/components/FilterList";
import type { Blessing } from "@/lib/types";

export const metadata = { title: "Bênçãos" };
export const revalidate = 60;

export default async function Bencaos() {
  const { data } = await publicClient().from("blessings").select("*").is("campaign_id", null).eq("status", "published").order("grp").order("is_extra").order("name");
  const list = (data ?? []) as Blessing[];
  const groups = ["I", "II", "III", "IV", "V", "VI"].filter((g) => list.some((b) => b.grp === g));
  const entries = list.map((b) => ({
    id: b.id, text: b.name, section: b.grp, facets: { grupo: b.grp },
    node: (
      <Card title={b.name} actions={b.is_extra ? <span className="badge border-gold-400 text-gold-300">✦ Extra do grupo</span> : undefined}>
        <p className="text-sm text-parch-300">{b.effect || b.description}</p>
      </Card>
    ),
  }));
  return (
    <>
      <PageTitle sub="Níveis especiais 3, 5, 8, 13 e 21 concedem o direito a uma bênção (máx. 5 comuns). A bênção extra de cada grupo não conta no limite. Arcanos e Bispos têm a Bênção Completa, que não ocupa slot.">As 22 Bênçãos</PageTitle>
      <FilterList entries={entries} groups={[{ key: "grupo", label: "Grupos", options: groups.map((g) => [g, g] as [string, string]) }]}
        sections={groups.map((g) => ({ key: g, title: `Grupo ${g}` }))} placeholder="Pesquisar bênção…" empty="Nenhuma bênção encontrada." gridClass="grid gap-4 md:grid-cols-2 [&>*>*]:h-full" />
    </>
  );
}
