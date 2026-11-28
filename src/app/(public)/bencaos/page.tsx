import { publicClient } from "@/lib/supabase/public";
import { PageBlocks } from "@/components/PageBlocks";
import { ExtraFields } from "@/components/edit/ExtraFields";
import { AddBar, ItemControls } from "@/components/edit/ContentControls";
import { BlessingSecrets } from "@/components/edit/BlessingSecrets";
import { pageTexts } from "@/lib/page-texts";
import { EditableText } from "@/components/edit/PageEdit";
import { GROUP_TITLES, groupTextKey, groupTitles } from "@/lib/blessing-groups";
import { Card, PageTitle } from "@/components/ui";
import { FilterList } from "@/components/FilterList";
import type { Blessing } from "@/lib/types";

export const metadata = { title: "Bênçãos" };
export const revalidate = 60;

export default async function Bencaos() {
  const { data } = await publicClient().from("blessings").select("*").is("campaign_id", null).eq("status", "published").order("grp").order("is_extra").order("name");
  const list = (data ?? []) as Blessing[];
  const text = await pageTexts("bencaos");
  const { data: saved } = await publicClient().from("page_texts").select("key,value").like("key", "bencaos.grupo_%");
  const names = groupTitles(saved);
  const groups = ["I", "II", "III", "IV", "V", "VI"].filter((g) => list.some((b) => b.grp === g));
  const entries = list.map((b) => ({
    id: b.id, text: b.name, section: b.grp, facets: { grupo: b.grp },
    node: (
      <Card title={b.name} actions={<span className="flex items-center gap-2">{b.is_extra && <span className="badge border-gold-400 text-gold-300">✦ Extra do grupo</span>}<BlessingSecrets id={b.id} name={b.name} /><ItemControls kind="bencaos" id={b.id} name={b.name} /></span>}>
        <p className="text-sm text-parch-300">{b.effect || b.description}</p>
        <ExtraFields fields={b.extra_fields} />
      </Card>
    ),
  }));
  return (
    <>
      <PageTitle sub={text("subtitulo", "Níveis especiais 3, 5, 8, 13 e 21 concedem o direito a uma bênção (máx. 5 comuns). A bênção extra de cada grupo não conta no limite. Arcanos e Bispos têm a Bênção Completa, que não ocupa slot.", "subtítulo de Bênçãos")}>{text("titulo", "As 22 Bênçãos", "título de Bênçãos")}</PageTitle>
      <AddBar options={[{ kind: "bencaos", label: "Nova bênção" }]} />
      <FilterList entries={entries} groups={[{ key: "grupo", label: "Tipo de build", options: groups.map((g) => [g, names[g]] as [string, string]) }]}
        sections={groups.map((g) => ({ key: g, title: <EditableText k={groupTextKey(g)} value={names[g]} fallback={GROUP_TITLES[g]} label={`nome do grupo ${names[g]}`} /> }))} placeholder="Pesquisar bênção…" empty="Nenhuma bênção encontrada." gridClass="grid gap-4 md:grid-cols-2 [&>*>*]:h-full" />
      <PageBlocks page="bencaos" />
    </>
  );
}
