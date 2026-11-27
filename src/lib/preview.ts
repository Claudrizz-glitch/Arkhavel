/** "Ver como jogador" dentro da campanha. O cookie diz de quem é a visão: `<campanha>.u.<usuário>` ou `<campanha>.s.<ficha>`. */
export const PREVIEW_COOKIE = "ver_como";
/** Dono inexistente, para ver uma ficha que ainda não pertence a ninguém. */
export const NOBODY = "00000000-0000-0000-0000-000000000000";

export function parsePreview(value: string | undefined, campaignId: string): { kind: "user" | "sheet"; id: string } | null {
  const [camp, kind, id] = (value ?? "").split(".");
  if (camp !== campaignId || !id || (kind !== "u" && kind !== "s")) return null;
  return { kind: kind === "u" ? "user" : "sheet", id };
}
/** Espelha o RLS: o jogador enxerga só as próprias fichas (ou a ficha escolhida na visualização). */
export function visibleSheets<T extends { id: string; owner_id: string | null }>(sheets: T[], preview: { userId: string; sheetId: string | null } | null): T[] {
  return preview ? sheets.filter((s) => s.owner_id === preview.userId || s.id === preview.sheetId) : sheets;
}
/** No navegador: há visualização ligada para a campanha desta página? */
export function previewing(): boolean {
  if (typeof document === "undefined") return false;
  const campaign = /^\/campanha\/([^/]+)/.exec(window.location.pathname)?.[1];
  const value = new RegExp(`(?:^|; )${PREVIEW_COOKIE}=([^;]*)`).exec(document.cookie)?.[1];
  return !!campaign && !!parsePreview(value, campaign);
}
