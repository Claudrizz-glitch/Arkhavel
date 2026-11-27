"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/** Republica as páginas públicas logo depois que o Mestre autorizado salva conteúdo oficial. */
export async function refreshPublicContent() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return;
  const { data } = await sb.from("profiles").select("is_master").eq("id", user.id).maybeSingle();
  if (data?.is_master) revalidatePath("/", "layout");
}
