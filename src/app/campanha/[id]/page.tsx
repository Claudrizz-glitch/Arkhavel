import { BodyStatus } from "@/components/BodyFigure";
import { campaignContext } from "@/lib/data";
import { Card, Empty, StatusBadge } from "@/components/ui";
import { CampaignCards, CampaignInfoButton, type CampaignCard } from "@/components/CampaignEdit";
import { Markdown } from "@/components/Markdown";
import { CampaignCombat } from "@/components/CampaignCombat";
import { dateLabel, eclipseLabel, fictionalDate } from "@/lib/format";
import Link from "next/link";
import { RpcButton } from "@/components/client";
import type { Member, Sheet } from "@/lib/types";
import { visibleSheets } from "@/lib/preview";
import { sheetGroups } from "@/lib/sheet-groups";
import { Wallet } from "@/components/Wallet";
import { formatMoney } from "@/lib/money";

export default async function Visao({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { sb, campaign, role, user, preview, sessionTurn, sessionNumber } = await campaignContext(id);
  const gm = role === "mestre";
  const { data: ms } = await sb.from("campaign_members").select("*").eq("campaign_id", id);
  const members = (ms ?? []) as Member[];
  const { data: profs } = await sb.from("profiles").select("id,display_name").in("id", members.map((m) => m.user_id));
  const names = new Map((profs ?? []).map((p: { id: string; display_name: string }) => [p.id, p.display_name]));
  const { data: sh } = await sb.from("v_characters").select("*").eq("campaign_id", id).order("name");
  const sheets = visibleSheets((sh ?? []) as Sheet[], preview);
  const active = sheets.filter((s) => s.status === "ativa");
  const pend = sheets.filter((s) => s.status === "pendente" && s.kind === "jogador");
  const { data: gaps } = gm ? await sb.from("rule_gaps").select("*").is("campaign_id", null).eq("status", "aberta") : { data: [] };
  const { data: cd } = await sb.from("campaign_cards").select("*").eq("campaign_id", id).is("session_id", null).order("sort_order").order("created_at");
  const cards = ((cd ?? []) as CampaignCard[]).filter((c) => gm || c.visible);
  return (
    <div className="space-y-4">
    <CampaignCombat campaignId={id} />
    <div className="grid items-start gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <Card title="Estado da campanha" actions={gm ? <CampaignInfoButton campaign={campaign} label="✎ Editar" /> : undefined}>
          <div className="text-sm text-parch-300"><Markdown source={campaign.description || "Sem descrição."} /></div>
          {(() => { const fd = fictionalDate(campaign.current_turn, campaign.turn_seconds, campaign.calendar_config); return (<>
            <p className="mt-3 text-sm">Data de Arkhavel: <b className="text-gold-300">{dateLabel(fd)}</b> · {fd.time}</p>
            <p className="mt-1 text-sm text-parch-300">{eclipseLabel(fd)} · turno {sessionTurn}{sessionNumber ? ` da sessão ${sessionNumber}` : ""} (1 turno = {campaign.turn_seconds} s)</p></>); })()}
          <p className="mt-1 text-sm text-parch-300">Regeneração a cada {campaign.regen_interval_turns} turnos: {campaign.regen_hp} PV e {campaign.regen_mana} de Mana</p>
          <p className="mt-1 text-sm text-parch-300">Fichas por jogador: até {campaign.max_sheets_per_player} · Bênçãos comuns: até {campaign.max_common_blessings} · O nível sobe sozinho com 50 × nível de XP</p>
        </Card>
        {(() => {
          const pcs = sheetGroups(active)[0].sheets;
          if (!gm && !formatMoney(campaign.money) && !pcs.some((s) => formatMoney(s.money))) return null;
          return (
            <Card title="Caixas">
              <div className="space-y-2">
                <Wallet campaignId={id} label="Caixa comunitário" money={campaign.money} gm={gm} />
                {pcs.map((s) => <Wallet key={s.id} campaignId={id} characterId={s.id} label={s.name} money={s.money} gm={gm} />)}
              </div>
            </Card>);
        })()}
        <CampaignCards campaignId={id} cards={cards} gm={gm} />
        {gm && pend.length > 0 && (
          <Card title={`Fichas aguardando aprovação (${pend.length})`}>
            <ul className="space-y-1">{pend.map((s) => <li key={s.id}><Link href={`/campanha/${id}/fichas/${s.id}`}>{s.name}</Link> <span className="text-xs text-parch-500">— {names.get(s.owner_id ?? "") ?? "jogador"}</span></li>)}</ul>
          </Card>
        )}
        {(gm ? sheetGroups(active).filter((g) => g.sheets.length > 0) : [{ key: "meus", title: "Meus personagens ativos", sheets: active }]).map((g) => (
          <Card key={g.key} title={gm ? `${g.title} (${g.sheets.length})` : g.title}>
            {g.sheets.length === 0 ? <Empty>Nenhum personagem ativo no momento.</Empty> : (
              <ul className="grid gap-3 sm:grid-cols-2">{g.sheets.map((s) => (
              <li key={s.id} className="rounded-md border border-ink-600 p-3">
                <div className="mb-2 flex items-start gap-3">
                  {s.portrait_url && <img src={s.portrait_url} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-md border border-gold-600/30 object-cover object-top" />}
                  <div className="min-w-0">
                    <Link href={`/campanha/${id}/fichas/${s.id}`} className="font-display text-lg no-underline">{s.name}</Link>
                    <p className="text-xs text-parch-500">Nível {s.level} · {s.race_slug}{s.kind === "mestre" ? " · NPC (privado)" : ""}</p>
                  </div>
                </div>
                <BodyStatus sheet={s} className="h-32 w-32" />
              </li>))}</ul>)}
          </Card>))}
        {gm && active.length === 0 && <Card title="Personagens em jogo"><Empty>Nenhum personagem ativo no momento.</Empty></Card>}
        {gm && gaps && gaps.length > 0 && (
          <Card title={`Regras incompletas (${gaps.length})`}>
            <p className="mb-2 text-xs text-parch-500">Lacunas do documento oficial — nenhum valor foi inventado para elas.</p>
            <ul className="space-y-2 text-sm">{gaps.map((g: { id: string; topic: string; description: string }) => <li key={g.id}><b className="text-gold-300">{g.topic}.</b> {g.description}</li>)}</ul>
          </Card>
        )}
      </div>
      <div className="space-y-4">
        {gm && <Card title="Convite"><p className="text-sm text-parch-300">Envie este código aos jogadores:</p><p className="mt-2 select-all rounded bg-ink-900 p-2 text-center font-mono text-lg tracking-widest text-gold-300">{campaign.invite_code}</p></Card>}
        <Card title={`Membros (${members.length})`}>
          <ul className="space-y-1 text-sm">{members.map((m) => <li key={m.user_id} className="flex items-center justify-between gap-2"><span>{names.get(m.user_id) ?? "—"}{m.user_id === user.id ? " (você)" : ""}</span>
            <span className="flex items-center gap-2"><span className="badge border-ink-600">{m.role === "mestre" ? "Mestre" : "Jogador"}</span>
              {gm && m.role !== "mestre" && <RpcButton fn="remove_member" args={{ p_campaign: id, p_user: m.user_id }} label="Remover" className="btn btn-sm btn-danger" ok="Jogador removido."
                confirm={`Remover ${names.get(m.user_id) ?? "este jogador"} da campanha? As fichas dele voltam para você como fichas reservadas. Ele pode entrar de novo com o código de convite.`} />}</span></li>)}</ul>
        </Card>
      </div>
    </div>
    </div>
  );
}
