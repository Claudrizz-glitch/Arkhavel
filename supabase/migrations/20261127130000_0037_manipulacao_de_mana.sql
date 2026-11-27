-- 0037 — A categoria "Técnica fundamental" passa a se chamar "Manipulação de Mana", como no doc (pedido de 2026-11-27).

do $$
declare d text; n text;
begin
  d := pg_get_functiondef('public._spell_block'::regproc);
  n := replace(d, '''Técnica fundamental''', '''Manipulação de Mana''');
  if n = d then raise exception '_spell_block diferente do esperado: nada foi alterado'; end if;
  execute n;
end $$;

update public.spells set category = 'Manipulação de Mana' where category = 'Técnica fundamental';
