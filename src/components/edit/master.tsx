"use client";
import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/** Quem é o Mestre é decidido no navegador só para MOSTRAR os botões; quem grava ou apaga é barrado pelo RLS do banco.
 *  As páginas públicas continuam estáticas. */
type State = { master: boolean; preview: boolean };
const OFF: State = { master: false, preview: false };
const PREF = "arkhavel:ver-como-jogador";
let state: State = OFF;
let started = false;
const listeners = new Set<() => void>();
const set = (patch: Partial<State>) => { state = { ...state, ...patch }; listeners.forEach((l) => l()); };

function start() {
  if (started) return; started = true;
  try { set({ preview: localStorage.getItem(PREF) === "1" }); } catch { /* sem armazenamento: começa editando */ }
  const sb = createClient();
  sb.auth.onAuthStateChange((_event, session) => {
    if (!session) return set({ master: false });
    // fora do callback: consultar o banco dentro dele trava o cliente de autenticação
    setTimeout(async () => {
      const { data } = await sb.from("profiles").select("is_master").eq("id", session.user.id).maybeSingle();
      set({ master: !!data?.is_master });
    }, 0);
  });
}

function useMasterState() {
  const s = useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => state, () => OFF);
  useEffect(start, []);
  return s;
}
/** true quando os controles de edição devem aparecer. */
export function useEditing() { const s = useMasterState(); return s.master && !s.preview; }

export function EditModeToggle() {
  const s = useMasterState(); const path = usePathname();
  if (!s.master || path.startsWith("/campanha") || path.startsWith("/painel")) return null;
  return (
    <button type="button" className="btn btn-primary fixed bottom-4 right-4 z-40 !bg-ink-800 shadow-lg shadow-black/50" aria-pressed={!s.preview}
      onClick={() => { const preview = !s.preview; set({ preview }); try { localStorage.setItem(PREF, preview ? "1" : "0"); } catch { /* ignore */ } }}>
      {s.preview ? "✎ Voltar a editar" : "👁 Ver como jogador"}
    </button>
  );
}
