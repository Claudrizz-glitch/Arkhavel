import { campaignContext } from "@/lib/data";
import { CampaignCards, type CampaignCard } from "@/components/CampaignEdit";
import { Empty } from "@/components/ui";

export default async function Comercio({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { sb, role } = await campaignContext(id);
  const gm = role === "mestre";
  const { data } = await sb.from("campaign_cards").select("*").eq("campaign_id", id).eq("section", "comercio").order("sort_order").order("created_at");
  const cards = ((data ?? []) as CampaignCard[]).filter((c) => gm || c.visible);
  if (!gm && !cards.length) return <Empty>Nenhum comércio disponível no momento.</Empty>;
  return <CampaignCards campaignId={id} cards={cards} gm={gm} section="comercio" masonry />;
}
