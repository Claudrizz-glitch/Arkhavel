-- 0059 — set_xp e update_my_sheet já recusavam quem não está logado, mas ficavam executáveis pelo papel anon; agora só authenticated.
revoke execute on function public.set_xp(uuid, integer, text) from public, anon;
revoke execute on function public.update_my_sheet(uuid, text, text, text, text) from public, anon;
grant execute on function public.set_xp(uuid, integer, text) to authenticated;
grant execute on function public.update_my_sheet(uuid, text, text, text, text) to authenticated;
