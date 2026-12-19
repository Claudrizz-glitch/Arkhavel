-- Tag dourada "♾️ Passiva" nas bênçãos sem recarga definida (decisão do Mestre, 2026-12-18).
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.blessings set tags = '[{"text":"","color":"gold","title":"♾️ Passiva"}]'::jsonb
    where campaign_id is null and coalesce(uses_text,'') = '' and coalesce(recovery_text,'') = '';
end
$do$;
