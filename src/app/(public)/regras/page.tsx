import Link from "next/link";
import { publicClient } from "@/lib/supabase/public";
import { PageBlocks } from "@/components/PageBlocks";
import { ExtraFields } from "@/components/edit/ExtraFields";
import { AddBar, ItemControls } from "@/components/edit/ContentControls";
import { pageTexts } from "@/lib/page-texts";
import { PageTitle } from "@/components/ui";
import { FilterList } from "@/components/FilterList";
import { Markdown } from "@/components/Markdown";
import { Collapsible } from "@/components/Collapsible";
import type { Topic } from "@/lib/types";

export const metadata = { title: "Regras" };
export const revalidate = 60;

/** Cada tópico publicado vira um card completo. O Mestre edita, cria e exclui aqui mesmo na página. */
export default async function Regras() {
  const { data } = await publicClient().from("rule_topics").select("*").is("campaign_id", null).eq("status", "published").order("sort_order").order("title");
  const topics = (data ?? []) as Topic[];
  const text = await pageTexts("regras");
  const entries = topics.map((t) => ({
    id: t.id, text: `${t.title} ${t.body_md}`,
    node: (
      <section id={t.slug} className="card scroll-mt-4">
        <h2 className="card-title flex items-center justify-between gap-2"><span>{t.title}</span><span className="flex items-center gap-2"><Link href={`/regras/${t.slug}`} className="text-xs font-sans no-underline text-parch-500 hover:text-gold-300">link direto</Link><ItemControls kind="regras" id={t.id} name={t.title} /></span></h2>
        <Collapsible><div className="text-sm text-parch-100/90"><Markdown source={t.body_md} /><ExtraFields fields={t.extra_fields} /></div></Collapsible>
      </section>
    ),
  }));
  const index = topics.length > 1 && (
    <nav aria-label="Tópicos" className="mb-6 flex flex-wrap gap-2 text-sm">
      {topics.map((t) => <a key={t.id} href={`#${t.slug}`} className="badge border-ink-600 no-underline hover:border-gold-400">{t.title}</a>)}
    </nav>
  );
  return (
    <>
      <PageTitle sub={text("subtitulo", "Regras, lore e referências de Arkhavel", "subtítulo de Regras")}>{text("titulo", "Regras de Arkhavel", "título de Regras")}</PageTitle>
      <AddBar options={[{ kind: "regras", label: "Novo card de regra", initial: { sort_order: topics.length ? Math.max(...topics.map((t) => t.sort_order)) + 1 : 0 } }]} />
      <FilterList entries={entries} intro={index} placeholder="Pesquisar nas regras…" empty="Nenhum tópico encontrado." gridClass="space-y-6" />
      <PageBlocks page="regras" />
    </>
  );
}
