// Senha guardada pelo próprio navegador (Credential Management API: Chrome, Edge e Android).
// O site nunca grava a senha. Onde a API não existe (iPhone, Firefox), vale o preenchimento automático.
type PasswordData = { id: string; password: string };
type PasswordCtor = new (data: PasswordData) => Credential;
const ctor = () => (typeof window === "undefined" ? undefined : (window as unknown as { PasswordCredential?: PasswordCtor }).PasswordCredential);

export async function savePassword(email: string, password: string) {
  const Ctor = ctor();
  if (!Ctor || !email || !password) return;
  try { await navigator.credentials.store(new Ctor({ id: email, password })); } catch { /* o usuário recusou */ }
}

export async function savedPassword(): Promise<{ email: string; password: string } | null> {
  if (!ctor()) return null;
  try {
    const c = (await navigator.credentials.get({ password: true, mediation: "optional" } as CredentialRequestOptions)) as unknown as PasswordData | null;
    return c?.password ? { email: c.id, password: c.password } : null;
  } catch { return null; }
}

/** Depois de "Sair", o navegador volta a perguntar antes de entrar sozinho. */
export async function forgetSilentLogin() {
  try { await navigator.credentials?.preventSilentAccess(); } catch { /* sem suporte */ }
}
