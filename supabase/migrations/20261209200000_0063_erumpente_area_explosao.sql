-- 0063 — Erumpente: área da explosão (raio de 5 m, proposta) e o que o druída ganha ao enxertar o chifre (sem o couro).
do $do$
begin
  perform set_config('request.jwt.claims', '{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.creatures set
    damage = 'Chifrada 2d10; o alvo perfurado explode: 3d20 (explosão catastrófica) em raio de 5 m.',
    peculiarity = 'Couro repele a maioria dos feitiços; o chifre faz o alvo explodir. Um druída que enxerta o chifre (Transformação Parcial) não ganha o couro, e a explosão atinge também quem estiver na área, inclusive ele.'
  where name = 'Erumpente' and category = 'animal';
end
$do$;
