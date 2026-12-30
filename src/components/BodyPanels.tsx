"use client";
import { useState } from "react";
import { Msg, useRpc } from "./client";
import { bleedLoss } from "@/domain/bleeding";
import type { Absorption, Bleeding, BleedGradeRow, Sheet } from "@/lib/types";

/** Sangramentos e queimaduras ativos. O sangramento nasce do ferimento (boneco); aqui o Mestre o encerra. */
export function BleedingPanel({ sheet, grades, bleedings, bar, turnBase = 0 }: { sheet: Sheet; grades: BleedGradeRow[]; bleedings: Bleeding[]; bar: number | null; turnBase?: number }) {
  const { run, busy, msg, setMsg } = useRpc();
  const [note, setNote] = useState(""); const [grade, setGrade] = useState("2");
  const [bDmg, setBDmg] = useState(""); const [bTurns, setBTurns] = useState("");
  const active = bleedings.filter((b) => b.active);
  const lossPerTurn = active.reduce((a, b) => a + (b.kind === "queimadura" ? (b.flat_damage ?? 0) : b.rate_percent && bar ? bleedLoss(bar, b.rate_percent) : 0), 0);
  const lethal = active.some((b) => b.grade === 8);
  return (
    <div className="space-y-3">
      {lethal && <p role="alert" className="rounded-md border border-wine-400 bg-wine-700/40 p-3 text-sm font-semibold text-red-200">☠ MORTE IMINENTE no mesmo turno (grau 8). O sistema não declara a morte: o desfecho é decisão do Mestre.</p>}
      {sheet.status !== "ativa" && <p className="text-xs text-amber-300">Sangramentos só são processados em fichas ativas.</p>}
      {active.length === 0 ? <p className="text-sm text-parch-500">Nenhum sangramento ativo.</p> : (
        <>
          <p className="text-sm">Perda total estimada: <b className="text-red-300">{lossPerTurn}</b> por turno <span className="text-xs text-parch-500">(% do máximo atual, arredondado para cima)</span></p>
          <ul className="space-y-2">{active.map((b) => {
            const info = grades.find((x) => x.grade === b.grade);
            return (
              <li key={b.id} className="flex flex-wrap items-start justify-between gap-2 rounded-md border border-ink-600 p-2 text-sm">
                <span>{b.kind === "queimadura" ? <b className="text-gold-300">🔥 Queimadura — {b.flat_damage} por turno{b.turns_left ? ` · ${b.turns_left} turno(s) restantes` : " · até ser tratada"}</b> : b.kind === "privacao" ? <b className="text-gold-300">Privação de mana (5%/turno)</b> : <b className="text-gold-300">Grau {b.grade}{b.rate_percent ? ` — ${b.rate_percent}%` : " — morte iminente"}</b>}
                  {b.rate_percent && bar ? <span className="ml-2 text-xs text-red-300">−{bleedLoss(bar, b.rate_percent)}/turno</span> : null}
                  <span className="block text-xs text-parch-500">{b.kind === "queimadura" ? "Dano fixo por turno." : info?.description ?? "Mais de 1 minuto sem a barra cheia."}{b.note ? ` · ${b.note}` : ""} · {b.started_turn >= turnBase ? `desde o turno ${b.started_turn - turnBase}` : "desde uma sessão anterior"}</span></span>
                <button className="btn btn-sm" disabled={busy} onClick={async () => { if (window.confirm("Encerrar este sangramento?")) await run("remove_bleeding", { p_bleeding: b.id }, "Sangramento encerrado."); }}>Encerrar</button>
              </li>); })}</ul>
        </>)}
      <details className="text-sm"><summary className="cursor-pointer text-gold-300">Queimadura ou sangramento sem ferida</summary>
        {/* para efeitos que não passam pelo boneco, como o sangramento em área do Coração Rubro */}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <select className="input !w-56" aria-label="Grau do sangramento" value={grade} onChange={(e) => setGrade(e.target.value)}>{grades.map((x) => <option key={x.grade} value={x.grade}>Grau {x.grade} — {x.percent ? `${x.percent}% por turno` : "morte iminente"}</option>)}</select>
          <button className="btn btn-danger" disabled={busy || sheet.status !== "ativa"} onClick={async () => {
            const r = await run("add_bleeding", { p_char: sheet.id, p_grade: Number(grade), p_note: note, p_key: crypto.randomUUID() });
            if (r.ok) { setNote(""); setMsg({ kind: "ok", text: `Sangramento de grau ${r.data.grade} iniciado.` }); } }}>Iniciar sangramento</button>
        </div>
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <input className="input !w-24" inputMode="numeric" placeholder="Dano" aria-label="Dano da queimadura por turno" value={bDmg} onChange={(e) => setBDmg(e.target.value)} />
          <input className="input !w-32" inputMode="numeric" placeholder="Turnos (vazio = sem fim)" aria-label="Duração em turnos" value={bTurns} onChange={(e) => setBTurns(e.target.value)} />
          <input className="input !w-48" placeholder="Observação (opcional)" aria-label="Observação da queimadura" value={note} onChange={(e) => setNote(e.target.value)} />
          <button className="btn btn-danger" disabled={busy || sheet.status !== "ativa" || !(Number(bDmg) > 0)} onClick={async () => {
            const r = await run("add_burn", { p_char: sheet.id, p_damage: Number(bDmg), p_turns: bTurns === "" ? null : Number(bTurns), p_note: note });
            if (r.ok) { setBDmg(""); setBTurns(""); setNote(""); setMsg({ kind: "ok", text: `Queimadura iniciada: −${r.data.damage} por turno${r.data.turns ? ` por ${r.data.turns} turno(s)` : " até ser tratada"}.` }); } }}>Iniciar queimadura</button>
        </div>
      </details>
      <Msg m={msg} />
    </div>
  );
}

/** Forjado: absorção de mana e perfuração do núcleo. */
export function ForgedPanel({ sheet, absorptions, others, turnSeconds }: { sheet: Sheet; absorptions: Absorption[]; others: { id: string; name: string; mana: number | null }[]; turnSeconds: number }) {
  const { run, busy, msg, setMsg } = useRpc();
  const [mode, setMode] = useState<"passiva" | "ativa">("passiva"); const [src, setSrc] = useState("");
  const act = absorptions.find((a) => a.active);
  const perTurn = (mode === "passiva" ? 1 : 5) * turnSeconds;
  return (
    <div className="space-y-3">
      <p className="text-xs text-parch-500">O tempo de absorção é o tempo ficcional: a taxa por segundo é aplicada a cada turno de {turnSeconds} s quando o Mestre avança o turno (servidor, persistente — não há temporizador no navegador).</p>
      {act ? (
        <div className="rounded-md border border-emerald-600/60 bg-ink-900 p-3 text-sm">
          <p className="font-semibold text-emerald-300">● Absorção {act.mode === "passiva" ? "passiva por toque" : "ativa da natureza (meditação)"} em andamento — {act.rate_per_second} mana/s ({act.rate_per_second * turnSeconds} por turno)</p>
          <p className="text-xs text-parch-300">Origem: {act.source_character_id ? others.find((o) => o.id === act.source_character_id)?.name ?? "outra ficha" : act.mode === "ativa" ? "a natureza" : "toque (sem ficha de origem)"} · absorvido até agora: {act.total_absorbed}</p>
          <button className="btn mt-2" disabled={busy} onClick={() => run("stop_absorption", { p_absorption: act.id }, "Absorção encerrada.")}>Encerrar absorção</button>
        </div>
      ) : (
        <div className="space-y-2 rounded-md border border-ink-600 p-2">
          <label className="label" htmlFor="abm">Modalidade</label>
          <select id="abm" className="input" value={mode} onChange={(e) => setMode(e.target.value as "passiva" | "ativa")}><option value="passiva">Passiva por toque — 1 mana/s</option><option value="ativa">Ativa da natureza (meditação) — 5 mana/s</option></select>
          {mode === "passiva" && (<><label className="label" htmlFor="abs">Ficha de origem (opcional)</label>
            <select id="abs" className="input" value={src} onChange={(e) => setSrc(e.target.value)}><option value="">— toque sem ficha de origem —</option>{others.map((o) => <option key={o.id} value={o.id}>{o.name}{o.mana !== null ? ` (${o.mana} mana)` : ""}</option>)}</select></>)}
          <p className="text-xs text-parch-300">{perTurn} de mana por turno; para quando o destino enche ou a origem esgota.</p>
          <button className="btn btn-primary" disabled={busy || sheet.status !== "ativa"} onClick={() => run("start_absorption", { p_char: sheet.id, p_mode: mode, p_source: mode === "passiva" && src ? src : null, p_key: crypto.randomUUID() }, "Absorção iniciada.")}>Iniciar absorção</button>
        </div>)}
      {absorptions.filter((a) => !a.active).slice(0, 3).map((a) => <p key={a.id} className="text-xs text-parch-500">Encerrada ({a.ended_reason?.replace("_", " ")}): {a.mode}, absorveu {a.total_absorbed}.</p>)}
      <div className="divider" />
      <button className="btn btn-danger" disabled={busy || sheet.status === "morta"} onClick={async () => {
        if (!window.confirm("PERFURAÇÃO DO NÚCLEO: morte instantânea do Forjado. Esta ação marca a ficha como MORTA e não pode ser desfeita. Confirmar?")) return;
        const r = await run("pierce_core", { p_char: sheet.id, p_key: crypto.randomUUID() }); if (r.ok) setMsg({ kind: "ok", text: "Perfuração do núcleo registrada: personagem morto." }); }}>Registrar perfuração do núcleo</button>
      <p className="text-xs text-parch-500">Só acionada explicitamente: nenhum dano comum é tratado como perfuração.</p>
      <Msg m={msg} />
    </div>
  );
}
