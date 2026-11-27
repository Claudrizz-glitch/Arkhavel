"use client";
import { useRouter } from "next/navigation";
import { PREVIEW_COOKIE } from "@/lib/preview";

function setPreview(value: string | null) {
  document.cookie = `${PREVIEW_COOKIE}=${value ?? ""}; path=/campanha; SameSite=Lax; max-age=${value ? 60 * 60 * 6 : 0}`;
}

/** Seletor do Mestre no topo da campanha. */
export function PreviewSwitch({ campaignId, players }: { campaignId: string; players: { id: string; name: string }[] }) {
  const router = useRouter();
  if (players.length === 0) return <span className="text-xs text-parch-500">Sem jogadores para visualizar (use “ver como” dentro de uma ficha).</span>;
  return (
    <select className="input !w-auto !py-1 text-xs" aria-label="Ver a campanha como um jogador" value=""
      onChange={(e) => { if (!e.target.value) return; setPreview(`${campaignId}.u.${e.target.value}`); router.push(`/campanha/${campaignId}`); router.refresh(); }}>
      <option value="">👁 Ver como jogador…</option>
      {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
    </select>
  );
}

/** Dentro de uma ficha: ver essa ficha como o dono a vê, mesmo que ela ainda não tenha dono. */
export function PreviewSheetButton({ campaignId, sheetId }: { campaignId: string; sheetId: string }) {
  const router = useRouter();
  return <button type="button" className="btn btn-sm" onClick={() => { setPreview(`${campaignId}.s.${sheetId}`); router.refresh(); }}>👁 Ver esta ficha como jogador</button>;
}

export function PreviewBanner({ campaignId, name }: { campaignId: string; name: string }) {
  const router = useRouter();
  return (
    <div role="status" className="sticky top-0 z-30 border-b border-arcane-500 bg-ink-900 px-4 py-2 text-sm text-arcane-400">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
        <span>👁 Vendo a campanha como <b>{name}</b>. Somente leitura: nada é alterado.</span>
        <button type="button" className="btn btn-sm btn-primary" onClick={() => { setPreview(null); router.push(`/campanha/${campaignId}`); router.refresh(); }}>Voltar a ser Mestre</button>
      </div>
    </div>
  );
}
