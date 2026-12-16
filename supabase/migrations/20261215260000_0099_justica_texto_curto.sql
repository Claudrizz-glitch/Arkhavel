-- A Justiça: texto curto e correto (Mana x dano diretamente proporcionais; alcance/área/duração x dano inversamente). Decisão do Mestre, 2026-12-15.
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.blessings set effect = 'Modela o feitiço com um ajuste por conjuração. Diretamente proporcional: Mana com dano, ou Mana com duração (máx. ×2), metade ou dobro de ambos. Inversamente proporcional: alcance, área ou duração com dano (aumentar tira dano 1 para 1; diminuir devolve metade, máx. ×1,5; alcance mín. 1 m). Alvos dividem o dano. Conjura qualquer feitiço do arsenal fora dos slots por +50% de Mana.'
    where campaign_id is null and name = 'A Justiça';
end
$do$;
