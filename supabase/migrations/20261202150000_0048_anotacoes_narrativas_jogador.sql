-- 0048 — As anotações narrativas da ficha são públicas e o jogador escreve nelas (pedido de 2026-12-02).
-- update_my_sheet ganha p_narrative_notes. A assinatura muda, então a antiga é removida para não haver duas versões ambíguas.
drop function if exists public.update_my_sheet(uuid, text, text, text);
create function public.update_my_sheet(p_char uuid, p_description text default null, p_inventory_text text default null, p_portrait_url text default null, p_narrative_notes text default null)
returns void language plpgsql security definer set search_path to 'public' as $$
declare ch characters;
begin
  if auth.uid() is null then raise exception 'nao_autenticado' using errcode = '28000'; end if;
  select * into ch from characters where id = p_char for update;
  if not found or ch.kind <> 'jogador' or ch.owner_id <> auth.uid() then raise exception 'sem_permissao' using errcode = '42501'; end if;
  if ch.status = 'morta' then raise exception 'ficha_morta'; end if;
  update characters set description = coalesce(p_description, description), inventory_text = coalesce(p_inventory_text, inventory_text),
    portrait_url = coalesce(p_portrait_url, portrait_url), narrative_notes = coalesce(p_narrative_notes, narrative_notes), version = version + 1 where id = p_char;
end $$;

-- O histórico de alterações passa a ser privado do Mestre (o site só o usa na visão do Mestre).
drop policy if exists log_select on public.action_log;
create policy log_select on public.action_log for select using (public.is_gm(campaign_id));
