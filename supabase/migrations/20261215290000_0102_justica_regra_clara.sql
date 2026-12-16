-- A Justiça: escala de Mana sem limite e regra de alcance/área mais clara (decisão do Mestre, 2026-12-15).
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.blessings set effect = 'Modela o feitiço com um ajuste por conjuração: Mana com dano ou duração, na mesma proporção; alcance ou área com dano, em proporção inversa (+10% de alcance, −10% de dano; −10% de alcance, +5% de dano, máx. ×1,5). Conjura qualquer feitiço do arsenal fora dos slots por +50% de Mana.'
    where campaign_id is null and name = 'A Justiça';
end
$do$;
