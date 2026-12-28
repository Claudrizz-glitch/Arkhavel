import { publicClient } from "@/lib/supabase/public";
import { PageBlocks } from "@/components/PageBlocks";
import { ExtraFields } from "@/components/edit/ExtraFields";
import { AddBar, ItemControls } from "@/components/edit/ContentControls";
import { BlessingSecrets } from "@/components/edit/BlessingSecrets";
import { BlessingTrial } from "@/components/edit/BlessingTrial";
import { pageTexts } from "@/lib/page-texts";
import { EditableText } from "@/components/edit/PageEdit";
import { GROUP_TITLES, groupTextKey, groupTitles } from "@/lib/blessing-groups";
import { Card, PageTitle } from "@/components/ui";
import { BlessingTags } from "@/components/Tags";
import { FilterList } from "@/components/FilterList";
import { CustomTags } from "@/components/Tags";
import { TagManager } from "@/components/edit/TagManager";
import { tagLayout, type TagDef } from "@/lib/tags";
import type { Blessing } from "@/lib/types";

export const metadata = { title: "Bênçãos" };
export const revalidate = 60;

export default async function Bencaos() {
  const [{ data }, { data: defRows }] = await Promise.all([
    publicClient().from("blessings").select("*").is("campaign_id", null).eq("status", "published").order("grp").order("is_extra").order("name"),
    publicClient().from("tag_defs").select("*").eq("scope", "bencaos"),
  ]);
  const list = (data ?? []) as Blessing[];
  const text = await pageTexts("bencaos");
  const { data: saved } = await publicClient().from("page_texts").select("key,value").like("key", "bencaos.grupo_%");
  const names = groupTitles(saved);
  const groups = ["I", "II", "III", "IV", "V", "VI"].filter((g) => list.some((b) => b.grp === g));
  const layout = tagLayout((defRows ?? []) as TagDef[], groups.map((g) => [g, names[g]] as [string, string]));
  const entries = list.map((b) => ({
    id: b.id, text: b.name, section: layout.sectionOf(b.grp, b.tags), facets: { grupo: layout.facet(b.grp, b.tags) },
    node: (
      <Card title={b.name} actions={<span className="flex items-center gap-2">{b.is_extra && <span className="badge border-gold-400 text-gold-300">✦ Extra do grupo</span>}<BlessingSecrets id={b.id} name={b.name} /><ItemControls kind="bencaos" id={b.id} name={b.name} /></span>}>
        <CustomTags tags={b.tags} />
        <BlessingTags b={b} />
        <p className="text-sm text-parch-300">{b.effect || b.description}</p>
        <ExtraFields fields={b.extra_fields} />
        <BlessingTrial id={b.id} />
      </Card>
    ),
  }));
  return (
    <>
      <FilterList header={<>
      <PageTitle sub={text("subtitulo", "Os caminhos arcanos, agrupados pelo tipo de build.", "subtítulo de Bênçãos")}>{text("titulo", "As 22 Bênçãos", "título de Bênçãos")}</PageTitle>
      <AddBar options={[{ kind: "bencaos", label: "Nova bênção" }]} />
      <TagManager scope="bencaos" builtins={groups.map((g) => [g, names[g]] as [string, string])} />
      <PageBlocks page="bencaos-regras" top />
      </>} entries={entries} groups={[{ key: "grupo", label: "Grupo", options: layout.options }]}
        sections={layout.sections.map((x) => ({ key: x.key, title: groups.includes(x.key) && !layout.hasDef(x.key) ? <EditableText k={groupTextKey(x.key)} value={names[x.key]} fallback={GROUP_TITLES[x.key]} label={`nome do grupo ${names[x.key]}`} /> : x.title }))} placeholder="Pesquisar bênção…" empty="Nenhuma bênção encontrada." gridClass="grid gap-4 md:grid-cols-2 [&>*>*]:h-full" />
      <PageBlocks page="bencaos" />
    </>
  );
}
