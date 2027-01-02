import Link from "next/link";
import { campaignContext } from "@/lib/data";
import { CampaignInfoButton, ClockButton, DuplicateCampaignButton } from "@/components/CampaignEdit";
import { configFromJson } from "@/domain/calendar";
import { HeaderTime } from "@/components/HeaderTime";
import { SiteHeader, LastCampaignTracker } from "@/components/SiteHeader";
import { CampaignNav } from "@/components/CampaignNav";
import { PreviewSwitch, PreviewBanner } from "@/components/PlayerPreview";
import { RealtimeRefresh } from "@/components/client";
import { dateLabel, eclipseLabel, fictionalDate } from "@/lib/format";

const TABLES = ["campaigns", "characters", "encounters", "encounter_participants", "encounter_animals", "character_pets", "character_spells", "character_blessings", "character_items", "character_contracts", "character_modifiers", "campaign_cards"];
export default async function CampaignLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { sb, campaign, role, realRole, preview, sessionTurn, sessionNumber, sessionStart } = await campaignContext(id);
  const gm = role === "mestre";
  let players: { id: string; name: string }[] = []; let previewName = "";
  if (realRole === "mestre") {
    const { data: mem } = await sb.from("campaign_members").select("user_id").eq("campaign_id", id).eq("role", "jogador");
    const ids = ((mem ?? []) as { user_id: string }[]).map((m) => m.user_id);
    const { data: pf } = ids.length ? await sb.from("profiles").select("id,display_name").in("id", ids) : { data: [] };
    players = ((pf ?? []) as { id: string; display_name: string }[]).map((p) => ({ id: p.id, name: p.display_name }));
    if (preview?.sheetId) {
      const { data: sh } = await sb.from("characters").select("name").eq("id", preview.sheetId).maybeSingle();
      previewName = `o dono da ficha “${(sh as { name: string } | null)?.name ?? ""}”`;
    } else if (preview) previewName = players.find((p) => p.id === preview.userId)?.name ?? "jogador";
  }
  const fd = fictionalDate(campaign.current_turn, campaign.turn_seconds, campaign.calendar_config);
  const cal = configFromJson(campaign.calendar_config as Record<string, any> | null);
  const links = gm
    ? [["", "Visão geral"], ["/fichas", "Fichas"], ["/comercio", "Comércio"], ["/diario", "Diário"]]
    : [["", "Visão geral"], ["/fichas", "Minhas fichas"], ["/comercio", "Comércio"], ["/diario", "Diário"]];
  return (
    <>
      <SiteHeader />
      <LastCampaignTracker />
      {preview && <PreviewBanner name={previewName} />}
      <div className="border-b border-ink-700 bg-ink-900/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <div>
            <Link href="/painel" className="text-xs">← Meu painel</Link>
            <h1 className="text-xl">{campaign.name} <span className="badge ml-2 border-gold-600/50 align-middle text-xs">{gm ? "Mestre" : "Jogador"}</span>{gm && <span className="ml-2 align-middle"><CampaignInfoButton campaign={campaign} /></span>}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm text-parch-300">
            <span title={`Turno ${sessionTurn} ${sessionNumber ? `da sessão ${sessionNumber}` : ""} (1 turno = ${campaign.turn_seconds} s)`}><b className="text-gold-300">{dateLabel(fd)}</b> · {fd.time} · turno {sessionTurn}<span className="ml-2 text-xs text-parch-500">{eclipseLabel(fd)}</span></span>
            {gm && <HeaderTime campaignId={id} turn={campaign.current_turn} turnSeconds={campaign.turn_seconds} sessionStart={sessionStart} sessionNumber={sessionNumber} />}
            {gm && <ClockButton campaignId={id} now={fd} seasons={cal.seasons} daysPerSeason={cal.daysPerSeason} sessionTurn={sessionTurn} sessionNumber={sessionNumber} />}
            <RealtimeRefresh tables={TABLES} filter={`id=eq.${id}`} />
            {gm && <DuplicateCampaignButton campaignId={id} name={campaign.name} />}
            {gm && <PreviewSwitch campaignId={id} players={players} />}
          </div>
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-2"><CampaignNav base={`/campanha/${id}`} links={links as [string, string][]} /></div>
      </div>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </>
  );
}
