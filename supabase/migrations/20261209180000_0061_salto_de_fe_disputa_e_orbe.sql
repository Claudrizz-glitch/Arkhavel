-- 0061 — Salto de Fé com disputa de dados (decisão do Mestre, 2026-12-09), nota da Aparatação Perfeita e intervalo do Orbe de Selamento.
do $do$
begin
  perform set_config('request.jwt.claims', '{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);

  update public.spells set
    description = replace(description,
      'Todo corpo vivo resiste, mesmo inconsciente, por um conflito de almas decidido em testes opostos: o conjurador faz o Teste de Feitos Mágicos (CD 12) e o dono do corpo rola 1d20. O salto só acontece se o resultado do conjurador superar o do corpo; no empate, o corpo resiste. A diferença de nível não entra na conta: quem quiser vantagem usa Negação. Cadáveres não resistem.',
      'Todo corpo vivo resiste por um conflito de almas, em duas etapas: o conjurador passa pelo Teste de Feitos Mágicos (CD 12) e então disputa os dados com o dono do corpo, rolando 1d20 contra o 1d20 dele. Contra um corpo inconsciente, o salto acontece se o resultado do conjurador superar o do corpo; no empate, o corpo resiste. Contra um corpo consciente, é preciso superar o dado do corpo por 3 ou mais. Se o conjurador tiver nível menor que o dono do corpo e o salto der certo, o corpo inconsciente acorda automaticamente. A diferença de nível não entra na conta dos dados: quem quiser vantagem usa Negação. Cadáveres não resistem.'),
    restrictions = 'Irreversível. Todo corpo vivo resiste: CD 12 e depois disputa de dados.',
    notes = 'Disputa de dados definida pelo Mestre em 2026-12-09 (inconsciente: superar; consciente: superar por 3). A leitura de "nível menor" como o nível do conjurador é do Claude, a confirmar.'
  where name = 'Salto de Fé' and campaign_id is null;

  update public.spells set notes = 'CD = 10 + 1 a cada 10 m além do alcance base (a CD cadastrada é a base).'
  where name = 'Aparatação Perfeita' and campaign_id is null;

  update public.items set description = replace(description, 'com um intervalo entre uma liberação e a seguinte, definido pelo Mestre.', 'com um intervalo mínimo de 1 turno entre uma liberação e a seguinte.')
  where name = 'Orbe de Selamento';
end
$do$;
