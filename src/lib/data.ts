import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { parsePreview, PREVIEW_COOKIE, NOBODY } from "@/lib/preview";
import { createClient } from "@/lib/supabase/server";
import type { Campaign, Profile, Role } from "@/lib/types";

/** `cache` do React: layout e página da mesma navegação compartilham o resultado, sem repetir consultas. */
export const requireUser = cache(async () => {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/entrar");
  const { data: profile } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return { sb, user, profile: (profile ?? { id: user.id, display_name: user.email ?? "Aventureiro", is_master: false }) as Profile };
});
/** Contexto de uma campanha. Se o usuário não é membro, o RLS devolve vazio => 404 (não vaza existência). */
export const campaignContext = cache(async (id: string) => {
  const ctx = await requireUser();
  // O contador de turnos mostrado no site recomeça a cada sessão; o calendário usa o turno absoluto e continua.
  const [{ data: c }, { data: m }, { data: ses }] = await Promise.all([
    ctx.sb.from("campaigns").select("*").eq("id", id).maybeSingle(),
    ctx.sb.from("campaign_members").select("role").eq("campaign_id", id).eq("user_id", ctx.user.id).maybeSingle(),
    ctx.sb.from("sessions").select("number,start_turn").eq("campaign_id", id).not("started_at", "is", null).order("number", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (!c || !m) notFound();
  const sessionStart = Number((ses as { start_turn: number } | null)?.start_turn ?? 0);
  const campaign = c as Campaign;
  const realRole = (m as { role: Role }).role;
  // "Ver como jogador": só o Mestre ativa. O banco continua respondendo como Mestre, então CADA página precisa filtrar
  // o que o jogador não veria (use `role` e `preview`); nada é gravado enquanto a visualização está ligada.
  let preview: { userId: string; sheetId: string | null } | null = null;
  const wanted = realRole === "mestre" ? parsePreview((await cookies()).get(PREVIEW_COOKIE)?.value, id) : null;
  if (wanted?.kind === "user") {
    const { data: pm } = await ctx.sb.from("campaign_members").select("role").eq("campaign_id", id).eq("user_id", wanted.id).eq("role", "jogador").maybeSingle();
    if (pm) preview = { userId: wanted.id, sheetId: null };
  } else if (wanted?.kind === "sheet") {
    const { data: ps } = await ctx.sb.from("characters").select("owner_id").eq("campaign_id", id).eq("id", wanted.id).maybeSingle();
    if (ps) preview = { userId: (ps as { owner_id: string | null }).owner_id ?? NOBODY, sheetId: wanted.id };
  }
  return { ...ctx, user: preview ? { ...ctx.user, id: preview.userId } : ctx.user, preview, realRole, campaign, role: (preview ? "jogador" : realRole) as Role, sessionStart, sessionNumber: (ses as { number: number } | null)?.number ?? null,
    sessionTurn: Math.max(0, campaign.current_turn - sessionStart) };
});
export async function requireGm(id: string) {
  const ctx = await campaignContext(id);
  if (ctx.role !== "mestre") redirect(`/campanha/${id}`);
  return ctx;
}
/** Gerenciar sistema: conteúdo oficial, só para Mestres autorizados da plataforma. */
export async function requireMaster() {
  const ctx = await requireUser();
  if (!ctx.profile.is_master) redirect("/painel");
  return ctx;
}
