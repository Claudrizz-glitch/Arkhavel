"use client";
import { useState } from "react";
import { Msg, useRpc } from "./client";

type Mark = { name: string; hp: number; bonus: number; used?: "predacao" | "vigor" | null; value?: number };
type Hit = { base: number; bonus: number; total: number };
type State = { activated?: boolean; hunts?: number; bonus_dmg?: number; target?: { name: string; hp: number }; hunt?: { avg_hp: number; acc: number; hits: Hit[] }; marks?: Mark[] };
const d10 = (v: string) => /^([1-9]|10)$/.test(v.trim());

/** A Ovelha e o Lobo. Só o Mestre aciona; os dados são rolados na mesa e o resultado é informado aqui. */
export function WolfPanel({ charItem, state, gm, dead, targets, box }: { charItem: string; state: State; gm: boolean; dead: boolean; targets: { id: string; name: string }[]; box: string }) {
  const { run, busy, msg, setMsg } = useRpc();
  const [target, setTarget] = useState(""); const [name, setName] = useState(""); const [hp, setHp] = useState("");
  const [start, setStart] = useState(""); const [stop, setStop] = useState(""); const [dmg, setDmg] = useState(""); const [give, setGive] = useState("");
  const call = (action: string, args: Record<string, unknown> = {}, ok?: string) => run("wolf_action", { p_char_item: charItem, p_action: action, p_args: args }, ok);
  const num = "input !w-28 !py-1";
  const { target: tg, hunt } = state; const marks = state.marks ?? [];
  const next = hunt ? Math.floor(hunt.acc / 2) : 0; const last = hunt?.hits.at(-1);

  if (!state.activated) return (
    <div className={box}><p className="text-xs text-parch-300">Para ativar, o portador perfura o próprio peito com a flecha: contrato irreversível com o Lobo Astral.</p>
      {gm && <button className="btn btn-sm btn-danger" disabled={busy || dead} onClick={async () => { if (window.confirm("Ativar a flecha? O contrato é irreversível.")) await call("ativar", {}, "Contrato selado com o Lobo Astral."); }}>Ativar a flecha</button>}<Msg m={msg} /></div>);

  return (
    <div className={box}>
      <p>Caçadas realizadas: <b>{state.hunts ?? 0}</b>{state.bonus_dmg ? <> · Predação: <b className="text-gold-300">+{state.bonus_dmg}</b> em todo ataque</> : null}</p>
      {hunt ? (
        <div className="space-y-1 rounded border border-wine-400/60 p-2">
          <p>🐺 <b>Caçada contra {tg?.name}</b> — Vida máxima de cada um: <b>{hunt.avg_hp}</b>. Só o alvo vê o portador; o alvo é inatingível por outros.</p>
          <p>Dano acumulado: <b>{hunt.acc}</b> · próximo ataque (de qualquer lado) provoca <b className="text-xl text-red-300">+{next}</b> de dano verdadeiro.</p>
          {last && <p className="text-xs text-parch-300">Último ataque: {last.base} + {last.bonus} verdadeiro = <b>{last.total}</b> ({hunt.hits.length} ataque(s))</p>}
        </div>
      ) : tg ? <p>Alvo marcado: <b className="text-gold-300">{tg.name}</b> (Vida máx. {tg.hp}). A Caçada começa a 10 m da marca.</p> : <p className="text-parch-300">Nenhum alvo marcado.</p>}

      {gm && !hunt && (
        <div className="flex flex-wrap items-end gap-2">
          <select aria-label="Alvo" className="input !w-44 !py-1" value={target} onChange={(e) => setTarget(e.target.value)}><option value="">Alvo sem ficha…</option>{targets.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
          {!target && <><input aria-label="Nome do alvo" className="input !w-32 !py-1" placeholder="Nome" value={name} onChange={(e) => setName(e.target.value)} /><input aria-label="Vida máxima do alvo" className={num} inputMode="numeric" placeholder="Vida máx." value={hp} onChange={(e) => setHp(e.target.value)} /></>}
          <button className="btn btn-sm btn-primary" disabled={busy || dead || (!target && (name.trim() === "" || hp === ""))} onClick={async () => { const r = await call("marcar", target ? { target } : { name, hp: Number(hp) }, "Alvo marcado."); if (r.ok) { setTarget(""); setName(""); setHp(""); } }}>Marcar alvo</button>
          {tg && <><input aria-label="1d10 de sanidade ao iniciar" className={num} inputMode="numeric" placeholder="1d10" value={start} onChange={(e) => setStart(e.target.value)} />
            <button className="btn btn-sm btn-danger" disabled={busy || dead || !d10(start)} onClick={async () => { const r = await call("iniciar", { sanity: Number(start) }, `Caçada iniciada (−${start} de Sanidade).`); if (r.ok) setStart(""); }}>Iniciar Caçada</button></>}
        </div>)}

      {gm && hunt && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-end gap-2">
            <input aria-label="Dano do ataque, sem o adicional" className={num} inputMode="numeric" placeholder="Dano do ataque" value={dmg} onChange={(e) => setDmg(e.target.value)} />
            <button className="btn btn-sm btn-primary" disabled={busy || !(Number(dmg) >= 1)} onClick={async () => { const r = await call("ataque", { dmg: Number(dmg) }); if (r.ok) { const h = r.data.result as Hit; setDmg(""); setMsg({ kind: "ok", text: `Aplique ${h.total} de dano (${h.base} + ${h.bonus} verdadeiro).` }); } }}>Registrar ataque</button>
            <button className="btn btn-sm" disabled={busy || !last} onClick={() => call("desfazer", {}, "Último ataque desfeito.")}>Desfazer último</button>
          </div>
          <p className="text-xs text-parch-500">Informe o dano sem o adicional. Golpe dividido com o lobo conta como um só: registre o total. O dano em Vida é aplicado nas fichas pelo painel de dano.</p>
          <div className="flex flex-wrap items-end gap-2">
            <button className="btn btn-sm btn-primary" disabled={busy} onClick={() => { if (window.confirm("O alvo morreu? A Marca é coletada.")) void call("matar", {}, "Alvo abatido: Marca coletada."); }}>Matou o alvo</button>
            <input aria-label="1d10 de sanidade pela interrupção" className={num} inputMode="numeric" placeholder="1d10" value={stop} onChange={(e) => setStop(e.target.value)} />
            <button className="btn btn-sm" disabled={busy || !d10(stop)} onClick={async () => { const r = await call("cancelar", { sanity: Number(stop) }, `Caçada interrompida: Marca perdida (−${stop} de Sanidade).`); if (r.ok) setStop(""); }}>Interromper (+1d10)</button>
          </div>
        </div>)}

      {marks.length > 0 && (
        <div className="space-y-1">
          {gm && <label className="flex flex-wrap items-center gap-2 text-xs">1d10 para o sacrifício de uma Marca <input className="input !w-20 !py-1" inputMode="numeric" placeholder="1d10" value={give} onChange={(e) => setGive(e.target.value)} /></label>}
          <ul className="space-y-1">{marks.map((m, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2 rounded border border-ink-600 p-1 text-xs">
              <span>Marca: <b>{m.name}</b> (Vida {m.hp} · último adicional +{m.bonus}){m.used && <b className="ml-1 text-gold-300">{m.used === "vigor" ? `Vigor +${m.value} de Vida` : `Predação +${m.value} de dano`}</b>}</span>
              {gm && !m.used && <><button className="btn btn-sm" disabled={busy} onClick={() => call("consumir", { index: i, kind: "predacao" }, "Marca consumida: Predação.")}>Predação +{Math.floor(m.bonus / 10)}</button>
                <button className="btn btn-sm" disabled={busy} onClick={() => call("consumir", { index: i, kind: "vigor" }, "Marca consumida: Vigor.")}>Vigor +{Math.floor(m.hp / 10)}</button></>}
              {gm && <button className="btn btn-sm btn-danger" disabled={busy || !d10(give)} onClick={async () => { if (!window.confirm(`Sacrificar a Marca de ${m.name}? O benefício dela é perdido.`)) return; const r = await call("sacrificar", { index: i, sanity: Number(give) }, `Marca sacrificada (+${give} de Sanidade).`); if (r.ok) setGive(""); }}>Sacrificar</button>}
            </li>))}</ul>
        </div>)}
      <Msg m={msg} />
    </div>
  );
}
