"use client";
import { useState } from "react";
import { Msg, newKey, useRpc } from "./client";
import { Modal } from "./edit/Modal";
import { TimePanel } from "./CombatTime";

/** No topo da campanha: próximo turno com um clique; horas e dias numa janela. */
export function HeaderTime({ campaignId, turn, turnSeconds, sessionStart, sessionNumber }: { campaignId: string; turn: number; turnSeconds: number; sessionStart: number; sessionNumber: number | null }) {
  const { run, busy, msg } = useRpc(); const [open, setOpen] = useState(false);
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <button type="button" className="btn btn-sm btn-primary" disabled={busy} onClick={async () => {
        const r = await run("advance_turn", { p_campaign: campaignId, p_expected_turn: turn, p_by: 1, p_key: newKey() });
        const alerts = r.ok ? (r.data.alerts ?? []) as { name: string }[] : [];
        if (alerts.length) window.alert(`MORTE IMINENTE: ${alerts.map((a) => a.name).join(", ")}`);
      }}>Próximo turno ▶</button>
      <button type="button" className="btn btn-sm" onClick={() => setOpen(true)}>⏱ Passar tempo</button>
      {msg?.kind === "erro" && <Msg m={msg} />}
      {open && <Modal title="Passar o tempo" onClose={() => setOpen(false)}><TimePanel campaignId={campaignId} turn={turn} turnSeconds={turnSeconds} sessionStart={sessionStart} sessionNumber={sessionNumber} /></Modal>}
    </span>
  );
}
