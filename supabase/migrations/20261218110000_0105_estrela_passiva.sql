-- A Estrela: sem recarga, tag dourada Passiva (decisão do Mestre, 2026-12-18).
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.blessings set uses_text = '', tags = '[{"text":"","color":"gold","title":"♾️ Passiva"}]'::jsonb where campaign_id is null and name = 'A Estrela';
end
$do$;
