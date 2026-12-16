-- A Estrela: texto simples; Vida limitada a 20% da Vida máxima do receptor por turno (decisão do Mestre, 2026-12-15).
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.blessings set effect = 'Transfere Mana ou Vida entre o conjurador e aliados a até 10 m, até 20 por turno e 100 por repouso. Perde-se 25% no caminho, e o doador nunca fica abaixo de metade do próprio máximo. Vida: o receptor recebe no máximo 20% da própria Vida máxima por turno. Anões não doam nem recebem Mana, e Forjados não doam Mana.'
    where campaign_id is null and name = 'A Estrela';
end
$do$;
