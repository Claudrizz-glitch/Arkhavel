-- A Estrela reworkada (ancora o feitiço, não ocupa slot, máx. 2) e A Justiça com Mana x duração (decisão do Mestre, 2026-12-15).
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.blessings set effect = 'Ancora um feitiço ativo como estrela: ele dura indefinidamente, pagando metade do custo base de Mana a cada extensão, sem precisar conjurá-lo de novo, e não ocupa slot enquanto estiver ancorado. No máximo 2 estrelas ao mesmo tempo; a estrela se apaga se o conjurador ficar sem Mana, cair a 0 de Vida ou for anulado.'
    where campaign_id is null and name = 'A Estrela';
  update public.blessings set effect = 'Modela o feitiço, balanceando dois status diretamente proporcionais, com um único ajuste por conjuração. Mana e dano: metade ou o dobro de ambos. Mana e duração: metade ou o dobro de ambos, no máximo ×2 de duração. Alcance, área ou duração por dano: aumentar o valor tira dano 1 para 1; diminuir devolve só metade, no máximo ×1,5 de dano. Alvos: o dano total é dividido entre eles. Alcance mínimo de 1 m. Também conjura qualquer feitiço do arsenal fora dos slots, pagando +50% de Mana.'
    where campaign_id is null and name = 'A Justiça';
end
$do$;
