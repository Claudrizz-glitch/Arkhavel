import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { publicClient } from "@/lib/supabase/public";
import { PageTitle } from "@/components/ui";
import { RaceDetail } from "@/components/RaceDetail";
import { PageBlocks } from "@/components/PageBlocks";
import { RaceControls } from "@/components/edit/RaceControls";
import type { ProgRow, ProgTable, Race, Variant } from "@/lib/types";

export const revalidate = 60;
export async function generateStaticParams() {
  const { data } = await publicClient().from("races").select("slug");
  return (data ?? []).map((r: { slug: string }) => ({ slug: r.slug })).filter((r) => r.slug !== "druida_puro" && r.slug !== "forjado");
}

export default async function Raca({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug === "druida_puro") redirect("/racas/druida");
  if (slug === "forjado") redirect("/arcanismo#forjar");
  const sb = publicClient();
  const { data: race } = await sb.from("races").select("*").eq("slug", slug).maybeSingle();
  if (!race) notFound();
  const r = race as Race;
  const tables = r.slug === "druida" ? [r.default_progression, "druida_puro"] : [r.default_progression];
  const [{ data: rows }, { data: vars }, { data: tabs }] = await Promise.all([
    sb.from("progression_rows").select("*").in("table_slug", tables).order("level"),
    sb.from("race_variants").select("*").eq("race_slug", slug),
    sb.from("progression_tables").select("*").in("slug", tables),
  ]);
  const all = (rows ?? []) as ProgRow[]; const info = (tabs ?? []) as ProgTable[];
  return (
    <>
      <PageTitle>{r.name} <span className="align-middle"><RaceControls slug={r.slug} name={r.name} hidden={r.hidden} /></span></PageTitle>
      <RaceDetail r={r} vars={(vars ?? []) as Variant[]} rows={all} tabs={info} />
      <PageBlocks page={`raca:${r.slug}`} />
      <p className="mt-6"><Link href="/racas">← Todas as raças</Link></p>
    </>
  );
}
