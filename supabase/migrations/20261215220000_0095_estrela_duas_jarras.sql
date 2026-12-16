-- A Estrela: novo conceito, as duas jarras (transferência de Mana ou Vida com limites contra exploit). Decisão do Mestre, 2026-12-15.
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.blessings set effect = 'Derrama as duas jarras: transfere Mana ou Vida do conjurador, ou de um aliado a até 10 m, para outro, até 20 por turno e 100 por repouso. Só entre o mesmo tipo (Mana com Mana, Vida com Vida), e 25% da quantidade se perde no caminho. O doador nunca fica abaixo de metade do próprio máximo. Quem não tem Mana (Anão) não doa nem recebe Mana, e quem usa a Mana como Vida (Forjado) não doa Mana.'
    where campaign_id is null and name = 'A Estrela';
end
$do$;
