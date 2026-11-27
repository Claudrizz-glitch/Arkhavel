import { notFound } from "next/navigation";
import Link from "next/link";
import { publicClient } from "@/lib/supabase/public";
import { PageBlocks } from "@/components/PageBlocks";
import { ExtraFields } from "@/components/edit/ExtraFields";
import { ItemControls } from "@/components/edit/ContentControls";
import { Markdown } from "@/components/Markdown";
import { PageTitle } from "@/components/ui";
import type { Topic } from "@/lib/types";

export const revalidate = 60;
export async function generateStaticParams() {
  const { data } = await publicClient().from("rule_topics").select("slug").is("campaign_id", null).eq("status", "published");
  return (data ?? []).map((t: { slug: string }) => ({ slug: t.slug }));
}

export default async function Topico({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const sb = publicClient();
  const { data } = await sb.from("rule_topics").select("*").is("campaign_id", null).eq("status", "published").eq("slug", slug).maybeSingle();
  if (!data) notFound();
  const t = data as Topic;
  return (<><PageTitle>{t.title} <span className="align-middle"><ItemControls kind="regras" id={t.id} name={t.title} /></span></PageTitle><article><Markdown source={t.body_md} /><ExtraFields fields={t.extra_fields} /></article><PageBlocks page={`regra:${t.slug}`} /><p className="mt-6"><Link href="/regras">← Todas as regras</Link></p></>);
}
