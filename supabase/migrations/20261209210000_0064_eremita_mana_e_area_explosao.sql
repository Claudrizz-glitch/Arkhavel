-- 0064 — O Eremita passa a anular efeitos por Mana (20 por efeito, acumulável) e a tabela de explosões ganha a área (raio).
do $do$
begin
  perform set_config('request.jwt.claims', '{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.blessings set effect = 'Em isolamento, sem aliados por perto, o portador pode anular efeitos sobre si pagando 20 de Mana por efeito, declarado antes da resolução. Anula, não mitiga, e acumula: cinco efeitos no mesmo turno custam 100 de Mana. Vale para condições, controle, ilusões, marcas, perda de turno, remoção de defesas, queimaduras e sangramentos mágicos, vindos de feitiços e bênçãos. Não anula dano direto. Contratos têm prioridade e não são impedidos.'
  where name = 'O Eremita';
  update public.rule_topics set body_md = replace(body_md,
    E'| Intensidade | Dano |\n|---|---|\n| Pequena | 1d10 |\n| Média | 1d20 |\n| Grande | 1d20 + 1d10 |\n| Massiva | 2d20 |\n| Catastrófica | 3d20 |',
    E'| Intensidade | Dano | Área (raio) |\n|---|---|---|\n| Pequena | 1d10 | 1 m |\n| Média | 1d20 | 2 m |\n| Grande | 1d20 + 1d10 | 3 m |\n| Massiva | 2d20 | 4 m |\n| Catastrófica | 3d20 | 5 m |')
  where slug = 'forca-e-forca-de-massa';
end
$do$;
