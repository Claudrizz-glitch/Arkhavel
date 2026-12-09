-- 0065 — O Eremita: o isolamento exigido cai de 30 m para 10 m (agora que ele custa Mana).
do $do$
begin
  perform set_config('request.jwt.claims', '{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.blessings set range_text = 'sem aliados em raio de 10 m' where name = 'O Eremita';
end
$do$;
