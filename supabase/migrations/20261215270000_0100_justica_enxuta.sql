-- A Justiça: texto enxuto, sem citar o tipo de proporção (decisão do Mestre, 2026-12-15).
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.blessings set effect = 'Modela o feitiço com um ajuste por conjuração: Mana com dano ou duração (metade ou dobro de ambos); alcance, área ou duração com dano (aumentar tira dano 1 para 1, diminuir devolve metade, máx. ×1,5); alvos dividem o dano. Conjura qualquer feitiço do arsenal fora dos slots por +50% de Mana.'
    where campaign_id is null and name = 'A Justiça';
end
$do$;
