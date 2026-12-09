-- 0057 — Queda: FM × 4 vale para ser atingido por algo que cai; o Dano de queda (1H) é o de quem cai.
do $do$
begin
  perform set_config('request.jwt.claims', '{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.rule_topics set body_md = replace(body_md, '| Queda de até 5 metros | FM × 4 |', '| Ser atingido por algo que cai de até 5 metros | FM × 4 |')
    where slug = 'forca-e-forca-de-massa';
  update public.rule_topics set body_md = replace(body_md, '**Dano de queda** = 1H, onde H é a altura da queda em metros. Exemplo: uma queda de 5 metros causa 5 de dano.', '**Dano de queda** (o que sofre quem cai) = 1H, onde H é a altura da queda em metros. Exemplo: cair de 5 metros causa 5 de dano. Já ser atingido por algo que cai usa a Força de Massa do objeto (tabela de aceleração).')
    where slug = 'combate-e-regras-gerais';
end
$do$;
