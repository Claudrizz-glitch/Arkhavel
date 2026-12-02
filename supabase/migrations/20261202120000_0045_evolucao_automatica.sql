-- 0045 — Evolução de nível sempre automática (pedido do Mestre, 2026-12-02): a regra é subir de nível pelo XP.
-- A opção de desligar sai da tela de configurações; aqui o banco passa a ligar sempre e a ignorar qualquer tentativa de desligar.
alter table public.campaigns alter column auto_level_up set default true;
update public.campaigns set auto_level_up = true where auto_level_up is distinct from true;

create or replace function public.update_campaign_settings(p_campaign uuid, p_settings jsonb)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  perform public._need_gm(p_campaign);
  update campaigns set
    name = coalesce(p_settings->>'name', name),
    description = coalesce(p_settings->>'description', description),
    regen_interval_turns = coalesce((p_settings->>'regen_interval_turns')::int, regen_interval_turns),
    regen_hp = coalesce((p_settings->>'regen_hp')::int, regen_hp),
    regen_mana = coalesce((p_settings->>'regen_mana')::int, regen_mana),
    max_sheets_per_player = coalesce((p_settings->>'max_sheets_per_player')::int, max_sheets_per_player),
    max_common_blessings = coalesce((p_settings->>'max_common_blessings')::int, max_common_blessings),
    calendar_config = coalesce(p_settings->'calendar_config', calendar_config)
  where id = p_campaign;
end $$;
