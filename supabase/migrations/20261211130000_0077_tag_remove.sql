-- Remover uma tag de verdade: tira de todos os itens/feitiços, apaga a definição e solta as subtags.
-- Arma, Armadura e Escudo passam a ser subtags de "Equipamentos" no filtro (a chave do tipo é 'equipamento').
create or replace function public.tag_remove(p_scope text, p_title text) returns int
language plpgsql set search_path = public as $$
declare n int := 0;
begin
  if not public.is_master() then raise exception 'Só o Mestre pode remover tags.'; end if;
  if p_scope = 'itens' then
    update items set tags = coalesce((select jsonb_agg(t) from jsonb_array_elements(tags) t where t->>'title' <> p_title), '[]'::jsonb)
      where tags @> jsonb_build_array(jsonb_build_object('title', p_title));
    get diagnostics n = row_count;
  elsif p_scope = 'feiticos' then
    update spells set tags = coalesce((select jsonb_agg(t) from jsonb_array_elements(tags) t where t->>'title' <> p_title), '[]'::jsonb)
      where tags @> jsonb_build_array(jsonb_build_object('title', p_title));
    get diagnostics n = row_count;
  else
    raise exception 'Página desconhecida.';
  end if;
  delete from tag_defs where scope = p_scope and title = p_title;
  update tag_defs set parent = null where scope = p_scope and parent = p_title;
  return n;
end $$;
revoke all on function public.tag_remove(text, text) from public, anon;
grant execute on function public.tag_remove(text, text) to authenticated;

update tag_defs set parent = 'equipamento' where scope = 'itens' and title in ('Arma', 'Armadura', 'Escudo');
