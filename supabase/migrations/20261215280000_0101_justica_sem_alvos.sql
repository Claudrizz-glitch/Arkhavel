-- A Justiça: sem duração x dano e sem divisão por alvos (não há feitiço que use). Decisão do Mestre, 2026-12-15.
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.blessings set effect = 'Modela o feitiço com um ajuste por conjuração: Mana com dano ou duração (metade ou dobro de ambos); alcance ou área com dano (aumentar tira dano 1 para 1, diminuir devolve metade, máx. ×1,5). Conjura qualquer feitiço do arsenal fora dos slots por +50% de Mana.'
    where campaign_id is null and name = 'A Justiça';
end
$do$;
