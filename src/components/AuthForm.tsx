"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Msg } from "./client";
import { savedPassword, savePassword } from "@/lib/credentials";

/** Mensagens do serviço de login (chegam em inglês). */
function translate(m: string) {
  const map: [RegExp, string][] = [
    [/invalid login/i, "E-mail ou senha incorretos."], [/not confirmed/i, "Confirme seu e-mail antes de entrar (verifique o spam)."],
    [/already registered/i, "Já existe uma conta com esse e-mail. Entre ou use “Esqueci a senha”."], [/rate limit|security purposes/i, "Muitas tentativas. Aguarde alguns minutos e tente de novo."],
    [/session missing/i, "O link de recuperação expirou ou foi aberto em outro navegador. Peça um novo em “Esqueci a senha”."],
    [/different from the old/i, "A nova senha precisa ser diferente da anterior."], [/password/i, "Senha não aceita. Use pelo menos 8 caracteres e evite senhas comuns."],
    [/valid email|invalid email|email address/i, "E-mail inválido."], [/fetch|network/i, "Sem conexão com o servidor. Tente de novo."]];
  return map.find(([r]) => r.test(m))?.[1] ?? m;
}

type Mode = "entrar" | "cadastrar" | "recuperar" | "nova-senha";
const TITLE: Record<Mode, string> = { entrar: "Entrar", cadastrar: "Criar conta", recuperar: "Recuperar senha", "nova-senha": "Definir nova senha" };

export function AuthForm({ mode }: { mode: Mode }) {
  const params = useSearchParams();
  // Decisão do Mestre: todo login abre o painel (nunca volta para a ficha ou a página que pediu o login).
  const next = "/painel";
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "erro"; text: string } | null>(null);
  // Links de e-mail voltam para o MESMO site em que a pessoa está (produção, preview ou localhost).
  // NEXT_PUBLIC_SITE_URL só é usado fora do navegador: em produção ele estava como localhost e quebrava a confirmação.
  const site = typeof window !== "undefined" ? window.location.origin : (process.env.NEXT_PUBLIC_SITE_URL ?? "");
  const notice = params.get("confirmado") ? { kind: "ok" as const, text: "E-mail confirmado! Agora entre com seu e-mail e senha." }
    : params.get("erro") === "recuperacao" ? { kind: "erro" as const, text: "O link de recuperação expirou, já foi usado ou foi aberto em outro navegador. Peça um novo em “Esqueci a senha” e abra no mesmo navegador." }
    : params.get("erro") === "link_invalido" ? { kind: "erro" as const, text: "Link inválido ou expirado. Se você já confirmou o e-mail, entre com seu e-mail e senha; senão, use “Esqueci a senha”." } : null;

  // Login salvo: com sessão aberta, vai direto ao painel; sem sessão, entra com a senha que o navegador guardou.
  const [email, setEmail] = useState("");
  useEffect(() => {
    if (mode !== "entrar" && mode !== "nova-senha") return;
    void (async () => {
      const sb = createClient();
      const { data } = await sb.auth.getUser();
      if (mode === "nova-senha") return setEmail(data.user?.email ?? "");
      if (data.user) return window.location.replace("/painel");
      const saved = await savedPassword();
      if (!saved) return;
      setBusy(true);
      const { error } = await sb.auth.signInWithPassword(saved);
      if (!error) return window.location.replace("/painel");
      setBusy(false); setMsg({ kind: "erro", text: translate(error.message) });
    })();
  }, [mode]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? f.get("username") ?? "").trim(); const password = String(f.get("password") ?? "");
    setBusy(true); setMsg(null);
    const sb = createClient();
    try {
      if (mode === "entrar") {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) return setMsg({ kind: "erro", text: translate(error.message) });
        // Navegação completa: é o que faz o navegador oferecer salvar a senha.
        await savePassword(email, password); window.location.assign(next);
      } else if (mode === "cadastrar") {
        if (password.length < 8) return setMsg({ kind: "erro", text: "A senha deve ter pelo menos 8 caracteres." });
        const display_name = String(f.get("nome") ?? "").trim() || email.split("@")[0];
        // O papel de Mestre NUNCA é escolhido aqui: profiles.is_master só muda por SQL administrativo.
        const { data, error } = await sb.auth.signUp({ email, password, options: { data: { display_name }, emailRedirectTo: `${site}/auth/callback` } });
        if (error) return setMsg({ kind: "erro", text: translate(error.message) });
        if (data.session) { await savePassword(email, password); window.location.assign(next); }
        else setMsg({ kind: "ok", text: "Enviamos um e-mail de confirmação (verifique o spam). Se você já tinha conta com esse e-mail, nada chega: use Entrar ou “Esqueci a senha”." });
      } else if (mode === "recuperar") {
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${site}/auth/callback?next=/nova-senha` });
        if (error) return setMsg({ kind: "erro", text: translate(error.message) });
        setMsg({ kind: "ok", text: "Se o e-mail existir, enviamos o link de recuperação." });
      } else {
        if (password.length < 8) return setMsg({ kind: "erro", text: "A senha deve ter pelo menos 8 caracteres." });
        const { error } = await sb.auth.updateUser({ password });
        if (error) return setMsg({ kind: "erro", text: translate(error.message) });
        setMsg({ kind: "ok", text: "Senha alterada." }); await savePassword(email, password); window.location.assign(next);
      }
    } finally { setBusy(false); }
  }
  return (
    <div className="mx-auto mt-10 max-w-md">
      <section className="card">
        <h1 className="mb-4 text-2xl">{TITLE[mode]}</h1>
        {mode === "entrar" && notice && !msg && <div className="mb-3"><Msg m={notice} /></div>}
        <form method="post" onSubmit={submit} className="space-y-3">
          {mode === "nova-senha" && (<div><label className="label" htmlFor="username">E-mail</label><input id="username" name="username" type="email" readOnly autoComplete="username" value={email} className="input opacity-70" /></div>)}
          {mode === "cadastrar" && (<div><label className="label" htmlFor="nome">Nome de exibição</label><input id="nome" name="nome" className="input" maxLength={60} /></div>)}
          {mode !== "nova-senha" && (<div><label className="label" htmlFor="email">E-mail</label><input id="email" name="email" type="email" required autoComplete={mode === "entrar" ? "username" : "email"} className="input" /></div>)}
          {mode !== "recuperar" && (<div><label className="label" htmlFor="password">{mode === "nova-senha" ? "Nova senha" : "Senha"}</label>
            <input id="password" name="password" type="password" required minLength={mode === "entrar" ? 1 : 8} autoComplete={mode === "entrar" ? "current-password" : "new-password"} className="input" /></div>)}
          <Msg m={msg} />
          <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Aguarde…" : TITLE[mode]}</button>
        </form>
        <p className="mt-4 space-x-3 text-sm">
          {mode !== "entrar" && <Link href="/entrar">Já tenho conta</Link>}
          {mode !== "cadastrar" && <Link href="/cadastrar">Criar conta</Link>}
          {mode === "entrar" && <Link href="/recuperar-senha">Esqueci a senha</Link>}
        </p>
        {mode === "cadastrar" && <p className="mt-3 text-xs text-parch-500">Novas contas sempre entram como jogador. O papel de Mestre é concedido apenas pelo administrador do projeto.</p>}
      </section>
    </div>
  );
}
