-- A Justiça: modelagem de Mana/dano, alcance, área e duração por dano, e divisão do dano entre alvos (decisão do Mestre, 2026-12-15).
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.blessings set effect = 'Modela o feitiço, balanceando dois status diretamente proporcionais, com um único ajuste por conjuração. Mana e dano: metade ou o dobro de ambos. Alcance, área ou duração por dano: aumentar o valor tira dano 1 para 1; diminuir devolve só metade, no máximo ×1,5 de dano. Alvos: o dano total é dividido entre eles. Alcance mínimo de 1 m. Também conjura qualquer feitiço do arsenal fora dos slots, pagando +50% de Mana.'
    where campaign_id is null and name = 'A Justiça';
end
$do$;
