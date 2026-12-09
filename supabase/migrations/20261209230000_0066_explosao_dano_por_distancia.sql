-- 0066 — Explosões: dano cheio até metade do raio, metade da metade até a borda (proposta aprovada pelo Mestre, 2026-12-09).
do $do$
begin
  perform set_config('request.jwt.claims', '{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.rule_topics set body_md = replace(body_md,
    E'| Intensidade | Dano | Área (raio) |\n|---|---|---|\n| Pequena | 1d10 | 1 m |\n| Média | 1d20 | 2 m |\n| Grande | 1d20 + 1d10 | 3 m |\n| Massiva | 2d20 | 4 m |\n| Catastrófica | 3d20 | 5 m |',
    E'| Intensidade | Dano | Raio | Dano cheio até |\n|---|---|---|---|\n| Pequena | 1d10 | 1 m | 0,5 m |\n| Média | 1d20 | 2 m | 1 m |\n| Grande | 1d20 + 1d10 | 3 m | 1,5 m |\n| Massiva | 2d20 | 4 m | 2 m |\n| Catastrófica | 3d20 | 5 m | 2,5 m |\n\nO dano é rolado uma vez. Quem está até metade do raio sofre o dano cheio; da metade até a borda, sofre metade (arredondado para baixo); fora do raio, nada.')
  where slug = 'forca-e-forca-de-massa';
  update public.creatures set damage = 'Chifrada 2d10; o alvo perfurado explode: 3d20 (explosão catastrófica, raio de 5 m, dano cheio até 2,5 m).'
  where name = 'Erumpente' and category = 'animal';
end
$do$;
