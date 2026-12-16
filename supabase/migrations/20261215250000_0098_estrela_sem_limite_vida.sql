-- A Estrela: remove o limite de 20% da Vida do receptor (já há o teto de 20 por turno). Decisão do Mestre, 2026-12-15.
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.blessings set effect = 'Transfere Mana ou Vida entre o conjurador e aliados a até 10 m, até 20 por turno, com perda de 25% no caminho.'
    where campaign_id is null and name = 'A Estrela';
end
$do$;
