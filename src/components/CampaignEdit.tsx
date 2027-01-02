"use client";
import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { friendly } from "@/lib/errors";
import { previewing } from "@/lib/preview";
import { Msg, useRpc } from "./client";
import { Modal } from "./edit/Modal";
import { Markdown } from "./Markdown";
import { Masonry } from "./Masonry";
import { Card } from "./ui";
import type { Campaign } from "@/lib/types";

/** Edição do Mestre dentro da campanha. As páginas só desenham estes controles para o Mestre; quem barra é o banco. */

/* ---------- dados e configurações da campanha ---------- */
export function CampaignInfoButton({ campaign, label = "✎" }: { campaign: Campaign; label?: string }) {
  const { run, busy, msg } = useRpc(); const [open, setOpen] = useState(false);
  const num = (key: "regen_interval_turns" | "regen_hp" | "regen_mana" | "max_sheets_per_player" | "max_common_blessings", text: string, min: number) => (
    <div><label className="label" htmlFor={`ci-${key}`}>{text}</label><input id={`ci-${key}`} name={key} type="number" min={min} required className="input" defaultValue={campaign[key]} /></div>);
  return (
    <>
      <button type="button" className="btn btn-sm font-sans" aria-label="Editar campanha" title="Editar campanha" onClick={() => setOpen(true)}>{label}</button>
      {open && (
        <Modal title="Editar campanha" onClose={() => setOpen(false)}>
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={async (e) => {
            e.preventDefault(); const f = new FormData(e.currentTarget);
            const n = (k: string) => Number(f.get(k));
            const r = await run("update_campaign_settings", { p_campaign: campaign.id, p_settings: {
              name: String(f.get("name")).trim(), description: String(f.get("description")),
              regen_interval_turns: n("regen_interval_turns"), regen_hp: n("regen_hp"), regen_mana: n("regen_mana"),
              max_sheets_per_player: n("max_sheets_per_player"), max_common_blessings: n("max_common_blessings") } });
            if (r.ok) setOpen(false);
          }}>
            <div className="sm:col-span-2"><label className="label" htmlFor="ci-n">Nome</label><input id="ci-n" name="name" className="input" defaultValue={campaign.name} required maxLength={120} /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="ci-d">Descrição (os jogadores veem)</label><textarea id="ci-d" name="description" className="input" rows={10} defaultValue={campaign.description ?? ""} /></div>
            {num("regen_interval_turns", "Regeneração a cada (turnos)", 1)}
            {num("regen_hp", "PV por regeneração", 0)}
            {num("regen_mana", "Mana por regeneração", 0)}
            {num("max_sheets_per_player", "Máx. de fichas por jogador", 1)}
            {num("max_common_blessings", "Máx. de bênçãos comuns", 0)}
            <div className="sm:col-span-2"><button className="btn btn-primary" disabled={busy}>Salvar</button> <Msg m={msg} /></div>
          </form>
        </Modal>)}
    </>
  );
}

/* ---------- duplicar a campanha (ex.: os dois presentes do eclipse) ---------- */
export function DuplicateCampaignButton({ campaignId, name, label = "⧉ Duplicar" }: { campaignId: string; name: string; label?: string }) {
  const { run, busy, msg } = useRpc(); const router = useRouter(); const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn btn-sm" title="Criar uma cópia da campanha no ponto atual" onClick={() => setOpen(true)}>{label}</button>
      {open && (
        <Modal title="Duplicar campanha" onClose={() => setOpen(false)}>
          <form className="space-y-3" onSubmit={async (e) => {
            e.preventDefault(); const f = new FormData(e.currentTarget);
            const r = await run("fork_campaign", { p_campaign: campaignId, p_name: String(f.get("name")).trim() });
            if (r.ok && typeof r.data === "string") { setOpen(false); router.push(`/campanha/${r.data}`); }
          }}>
            <p className="text-sm text-parch-300">Cria uma campanha nova, idêntica a esta agora: fichas com Vida, Mana, Sanidade, itens, bênçãos, feitiços, contratos e efeitos, data e turno, sessões com roteiro, cards e combates. Os mesmos jogadores entram na cópia. Depois disso as duas seguem separadas: o que acontece numa não muda a outra.</p>
            <p className="text-xs text-parch-500">Não vão para a cópia: o histórico de ações e as fotos do Elmo Imortal (o “retornar” começa do zero na cópia).</p>
            <div><label className="label" htmlFor="dc-n">Nome da cópia</label><input id="dc-n" name="name" className="input" defaultValue={`${name} — cópia`.slice(0, 120)} required maxLength={120} /></div>
            <button className="btn btn-primary" disabled={busy}>{busy ? "Duplicando…" : "Duplicar"}</button><Msg m={msg} />
          </form>
        </Modal>)}
    </>
  );
}

/* ---------- data, hora e turno ---------- */
type Now = { year: number; season: string; day: number; time: string };
export function ClockButton({ campaignId, now, seasons, daysPerSeason, sessionTurn, sessionNumber, label = "✎ Data e turno" }: {
  campaignId: string; now: Now; seasons: string[]; daysPerSeason: number; sessionTurn: number; sessionNumber: number | null; label?: string;
}) {
  const clock = useRpc(); const turn = useRpc(); const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn btn-sm font-sans" onClick={() => { clock.setMsg(null); turn.setMsg(null); setOpen(true); }}>{label}</button>
      {open && (
        <Modal title="Data, hora e turno" onClose={() => setOpen(false)}>
          <div className="space-y-5">
            <form className="space-y-3" onSubmit={async (e) => {
              e.preventDefault(); const f = new FormData(e.currentTarget);
              const [h, m, s] = String(f.get("time")).split(":").map(Number);
              await clock.run("set_campaign_clock", { p_campaign: campaignId, p_year: Number(f.get("year")), p_season: String(f.get("season")), p_day: Number(f.get("day")), p_seconds: (h || 0) * 3600 + (m || 0) * 60 + (s || 0) }, "Data e hora ajustadas.");
            }}>
              <h3 className="text-lg">Data e hora atuais</h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div><label className="label" htmlFor="ck-d">Dia</label><input id="ck-d" name="day" type="number" min={1} max={daysPerSeason} className="input" defaultValue={now.day} required /></div>
                <div><label className="label" htmlFor="ck-s">Estação</label><select id="ck-s" name="season" className="input" defaultValue={now.season}>{seasons.map((x) => <option key={x}>{x}</option>)}</select></div>
                <div><label className="label" htmlFor="ck-y">Ano</label><input id="ck-y" name="year" type="number" className="input" defaultValue={now.year} required /></div>
                <div><label className="label" htmlFor="ck-t">Hora</label><input id="ck-t" name="time" type="time" step={1} className="input" defaultValue={now.time} required /></div>
              </div>
              <p className="text-xs text-parch-500">Só corrige o relógio: não passa turnos, não regenera e não gasta efeitos.</p>
              <button className="btn btn-primary" disabled={clock.busy}>Salvar data e hora</button><Msg m={clock.msg} />
            </form>
            <form className="space-y-3 border-t border-ink-700 pt-4" onSubmit={async (e) => {
              e.preventDefault(); const f = new FormData(e.currentTarget);
              await turn.run("set_session_turn", { p_campaign: campaignId, p_turn: Number(f.get("turn")) }, "Turno ajustado.");
            }}>
              <h3 className="text-lg">Turno{sessionNumber ? ` da sessão ${sessionNumber}` : ""}</h3>
              {sessionNumber ? (
                <>
                  <div className="w-40"><label className="label" htmlFor="ck-n">Turno atual</label><input id="ck-n" name="turn" type="number" min={0} className="input" defaultValue={sessionTurn} required /></div>
                  <p className="text-xs text-parch-500">Só corrige o contador: não muda a data nem as fichas.</p>
                  <button className="btn btn-primary" disabled={turn.busy}>Salvar turno</button><Msg m={turn.msg} />
                </>
              ) : <p className="text-sm text-parch-500">Inicie uma sessão no Diário para ter um contador de turnos próprio.</p>}
            </form>
          </div>
        </Modal>)}
    </>
  );
}

/* ---------- sessões ---------- */
export function SessionControls({ session, base }: { session: { id: string; number: number | null; title: string; date_label: string }; base: string }) {
  const { run, busy, msg } = useRpc(); const router = useRouter(); const [open, setOpen] = useState(false);
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button type="button" className="btn btn-sm" onClick={() => setOpen(true)}>✎ Editar sessão</button>
      <button type="button" className="btn btn-sm btn-danger" disabled={busy} onClick={async () => {
        if (!window.confirm(`Excluir a sessão ${session.number}? As anotações do grupo, as suas anotações, o roteiro e os cards dela são apagados e não voltam.`)) return;
        const r = await run("session_delete", { p_session: session.id });
        if (r.ok) router.push(base);
      }}>🗑 Excluir sessão</button>
      {!open && <Msg m={msg} />}
      {open && (
        <Modal title="Editar sessão" onClose={() => setOpen(false)}>
          <form className="space-y-3" onSubmit={async (e) => {
            e.preventDefault(); const f = new FormData(e.currentTarget);
            const r = await run("session_edit", { p_session: session.id, p_title: String(f.get("title")).trim(), p_number: Number(f.get("number")), p_date_label: String(f.get("date")).trim() });
            if (r.ok) setOpen(false);
          }}>
            <div className="w-32"><label className="label" htmlFor="se-n">Número</label><input id="se-n" name="number" type="number" min={1} className="input" defaultValue={session.number ?? 1} required /></div>
            <div><label className="label" htmlFor="se-t">Título</label><input id="se-t" name="title" className="input" defaultValue={session.title} maxLength={160} /></div>
            <div><label className="label" htmlFor="se-d">Data em Arkhavel</label><input id="se-d" name="date" className="input" defaultValue={session.date_label} maxLength={160} /></div>
            <button className="btn btn-primary" disabled={busy}>Salvar</button><Msg m={msg} />
          </form>
        </Modal>)}
    </span>
  );
}

/* ---------- cards da campanha e das sessões ---------- */
export type CampaignCard = { id: string; campaign_id: string; session_id: string | null; title: string; body_md: string; visible: boolean; sort_order: number; section?: string };

export function CampaignCards({ campaignId, sessionId = null, cards, gm, section = "", masonry = false }: { campaignId: string; sessionId?: string | null; cards: CampaignCard[]; gm: boolean; section?: string; masonry?: boolean }) {
  const sb = useMemo(() => createClient(), []); const router = useRouter();
  const [open, setOpen] = useState<CampaignCard | "novo" | null>(null);
  const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null);
  async function write(op: () => PromiseLike<{ data: unknown; error: { message: string } | null }>) {
    if (previewing()) { setError("Você está vendo como jogador: nada é alterado."); return false; }
    setBusy(true); setError(null);
    const { data, error } = await op();
    setBusy(false);
    if (error || !(data as unknown[] | null)?.length) { setError(error ? friendly(error.message) : "Nada foi alterado."); return false; }
    router.refresh(); return true;
  }
  const editing = open && open !== "novo" ? open : null;
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    const row = { title: String(f.get("title")).trim(), body_md: String(f.get("body")), visible: f.get("visible") === "on", sort_order: Number(f.get("order")) || 0 };
    if (await write(() => (editing ? sb.from("campaign_cards").update(row).eq("id", editing.id).select("id")
      : sb.from("campaign_cards").insert({ ...row, campaign_id: campaignId, session_id: sessionId, section }).select("id")))) setOpen(null);
  }
  const msg = error ? { kind: "erro" as const, text: error } : null;
  const card = (c: CampaignCard) => (
        <Card key={c.id} title={c.title} actions={gm ? (
          <span className="flex items-center gap-1 font-sans">
            {!c.visible && <span className="badge border-wine-400 text-xs">🔒 só você vê</span>}
            <button type="button" className="btn btn-sm" aria-label={`Editar ${c.title}`} title="Editar" onClick={() => { setError(null); setOpen(c); }}>✎</button>
            <button type="button" className="btn btn-sm btn-danger" aria-label={`Excluir ${c.title}`} title="Excluir" disabled={busy}
              onClick={() => { if (window.confirm(`Excluir o card “${c.title}” definitivamente?`)) write(() => sb.from("campaign_cards").delete().eq("id", c.id).select("id")); }}>🗑</button>
          </span>) : undefined}>
          <div className="text-sm text-parch-100/90"><Markdown source={c.body_md} /></div>
        </Card>
  );
  const add = gm ? (
        <button type="button" className="w-full rounded-lg border border-dashed border-gold-600/50 p-3 text-sm text-gold-300 hover:border-gold-400" onClick={() => { setError(null); setOpen("novo"); }}>
          + Adicionar card {sessionId ? "nesta sessão" : "na campanha"}
        </button>) : null;
  return (
    <>
      {masonry
        ? <Masonry maxCols={2} items={[...cards.map((c) => ({ key: c.id, node: card(c) })), ...(add ? [{ key: "novo", node: add }] : [])]} />
        : <>{cards.map(card)}{add}</>}
      {!open && <Msg m={msg} />}
      {open && (
        <Modal title={editing ? "Editar card" : "Novo card"} onClose={() => setOpen(null)}>
          <form className="space-y-3" onSubmit={submit}>
            <div><label className="label" htmlFor="cc-t">Título</label><input id="cc-t" name="title" className="input" defaultValue={editing?.title ?? ""} required maxLength={160} /></div>
            <div><label className="label" htmlFor="cc-b">Texto (## título, - listas, **negrito**, tabelas com |, ![legenda](endereço da imagem))</label><textarea id="cc-b" name="body" className="input" rows={10} defaultValue={editing?.body_md ?? ""} /></div>
            <div className="w-32"><label className="label" htmlFor="cc-o">Ordem</label><input id="cc-o" name="order" type="number" className="input" defaultValue={editing?.sort_order ?? 0} /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="visible" defaultChecked={editing?.visible ?? true} /> Visível aos jogadores</label>
            <button className="btn btn-primary" disabled={busy}>Salvar card</button><Msg m={msg} />
          </form>
        </Modal>)}
    </>
  );
}
