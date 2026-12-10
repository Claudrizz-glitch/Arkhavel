-- 0067 — Itens cujos dados ficam melhores em tabela: Fio Bifurcado, Coração Rubro e Estigma do Sem-Pele.
-- (ItemText passa a renderizar Markdown também quando o texto traz linhas de tabela.) Nenhum dado foi alterado.
do $do$
begin
  perform set_config('request.jwt.claims', '{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);

  update public.items set description = $t$Um punhal do Arcano do Mundo, obtém acúmulos ao perfurar com toda a lâmina uma alma humana intacta. Cada alma só pode conceder 1 acúmulo na existência inteira, independente de morte, ressurreição ou troca de corpo. Os acúmulos pertencem ao punhal, não ao portador, todos os efeitos se aplicam a quem está empunhando o punhal no momento.

A adaga possui dois caminhos exclusivos, que na alternância resetam progresso, eles são definidos pela forma de uso: **Apunhalar (Lâmina Ígnea)** ou **Lançar (Lâmina Boreal)**.

### Lâmina Ígnea
| Acúmulos | Efeito |
|---|---|
| 5 | A lâmina assume aspecto vulcânico e causa +1d4 de dano em todo contato físico. |
| 50 | A lâmina torna-se fervente, aplicando queimadura de 2 de dano por 2 turnos a cada perfuração. |
| 250 | O usuário torna-se imune a fogo e calor, incluindo efeitos mágicos e ambientais. |
| 300 | O punhal emana uma coluna de fogo de 30cm; tudo que o fogo tocar sofre queimadura de 4 HP por 3 turnos. |
| 350 | Perfuração garantida, atravessando armaduras, ossos densos, endurecimentos e defesas físicas. |
| 400 | Toda perfuração gera uma explosão interna de 1d10 de dano centrada no ponto de impacto. |
| 450 | Os apunhalamentos passam a carregar fogo eterno, causando 4 de dano por turno indefinidamente, até intervenção mágica, selamento ou morte. |
| 500 | O usuário assume uma forma totalmente flamejante, emanando calor e luz solar; seus movimentos atingem velocidade absurda e todo contato próximo é tratado como contato com fogo extremo. |

### Lâmina Boreal
| Acúmulos | Efeito |
|---|---|
| 5 | A lâmina assume forma invernal e pode ser invocada de volta indefinidamente, retornando em linha reta ou pelo caminho mais eficiente. Lançamento com alcance de 10m. |
| 50 | A adaga emana uma nuvem de nitrogênio líquido; o usuário torna-se imune a frio, congelamento e efeitos gélidos. |
| 250 | Perfuração garantida no lançamento, atravessando armaduras e endurecimentos físicos; o alcance aumenta para 30m. |
| 300 | Todo o trajeto do lançamento gera explosões climáticas sucessivas, cada uma criando uma onda de choque de frio em raio de 3m; alcance máximo passa a 50m. |
| 350 | Toda a área atravessada pelo trajeto é instantaneamente congelada, incluindo solo, estruturas e criaturas afetadas. |
| 400 | Em qualquer ponto da região congelada, o usuário pode fazer surgir uma estaca de gelo de até 2m de altura. |
| 450 | O alcance máximo do lançamento aumenta para 100m. |
| 500 | O usuário pode se teleportar instantaneamente para junto da adaga, aparecendo adjacente a ela e empunhando-a imediatamente. |$t$
  where name = 'Fio Bifurcado' and campaign_id is null;

  update public.items set description = $t$O Coração Rubro é um profano que deve ser consumido. Ao ser ingerido, substitui o coração original do portador, fundindo-se ao corpo e passando a regular vida, dor e poder por meio do sangue. A partir desse momento, todo sangramento deixa de ser apenas dano e passa a ser combustível. A perda de sangue do portador gera um multiplicador aplicado a um único atributo à escolha (dano, regeneração, ou velocidade). O valor do multiplicador é definido pela porcentagem de sangue ausente (hp perdido proporcional) na circulação atual. Trocar o atributo necessita de cura ou um novo ferimento.

Todo sangramento gera ou o multiplicativo de atributos ou a regeneração proporcional, porém qualquer cura só pode ocorrer no turno seguinte, tornando impossível burlar o limite fatal.

Múltiplos ferimentos de mesma potência somam de forma diluída (x0,5).

### Relação de HP perdido, multiplicador e sintomas
| HP perdido | Multiplicador | Sintomas |
|---|---|---|
| 9% | x1,2 | Aumento de frequência cardíaca |
| 17% | x1,5 | Tontura leve e suor frio |
| 34% | x2 | Visão turva, respiração acelerada, fraqueza |
| 50% | x2,5 | Confusão, dor no peito, perda de coordenação, fraqueza atenuada |
| 67% | x3 | Visão escurecendo, tremores fortes, perda de equilíbrio |
| 84% | x4 | Apagões, colapso muscular, estado de choque |
| 99% | x5 | Morte iminente no mesmo turno |

### Fases
| Fase | Níveis | Efeito |
|---|---|---|
| I — Sangue Pessoal | 1–7 | Apenas o portador sangra consegue gerar ferimentos em si mesmo mágicamente. |
| II — Contágio Rubro | 8–14 | Sangramento leve em raio de 10m (-2%/t). Buff em área: máximo 2x o buff original, independente do número de alvos (o ganho de cada alvo divide o buff). |
| III — Campo Hemodinâmico | 15–21 | Sangramento médio ao toque (-10%/t). Sangramento leve em raio de 20m (-2%/t). |$t$
  where name = 'Coração Rubro' and campaign_id is null;

  update public.items set description = replace(replace(replace(description,
$t$O estigma concede uma adaptação: Pode encapuzar um material físico ao toque. Ao
fazê-lo, consome 30 de mana, absorvendo matéria suficiente para recobrir todo o corpo.
Caso já exista uma pele ativa, ela é desfeita no processo, sem retorno de mana. O
material absorvido funde-se à composição interior do corpo, integrando-se a músculos,
tendões e ossos, movendo-se como parte natural do organismo. A resistência, peso e
propriedades da nova pele dependem exclusivamente do material escolhido.

A pele ativa pode ser manipulada por Transmutação, ao custo de 20 de mana, permitindo
que o Sem-Pele reorganize sua forma livremente: placas, dobras, lâminas, espinhos,
estruturas falsas ou superfícies lisas. Nenhuma matéria nova é criada — apenas
rearranjada dentro dos limites físicos do material absorvido.

O Sem-Pele pode ir além, absorvendo material extra para criar camadas adicionais sobre o
corpo. Volumes adicionais podem ser incorporados ao custo de 20 de mana a cada 5 litros
absorvidos. Essas camadas exigem manutenção constante de 5 de mana por turno a
cada 5 litros mantidos além da pele base.$t$,
$t$O estigma concede uma adaptação: pode encapuzar um material físico ao toque, absorvendo matéria suficiente para recobrir todo o corpo. Caso já exista uma pele ativa, ela é desfeita no processo, sem retorno de mana. O material absorvido funde-se à composição interior do corpo, integrando-se a músculos, tendões e ossos, movendo-se como parte natural do organismo. A resistência, peso e propriedades da nova pele dependem exclusivamente do material escolhido.

A pele ativa pode ser manipulada por Transmutação: o Sem-Pele reorganiza sua forma livremente, em placas, dobras, lâminas, espinhos, estruturas falsas ou superfícies lisas. Nenhuma matéria nova é criada, apenas rearranjada dentro dos limites físicos do material absorvido. Ele também pode absorver material extra para criar camadas adicionais sobre o corpo.

### Custos de mana
| Ação | Custo |
|---|---|
| Encapuzar um material (pele base) | 30 de mana |
| Transmutação da pele ativa | 20 de mana |
| Camadas adicionais | 20 de mana a cada 5 litros absorvidos |
| Manutenção das camadas adicionais | 5 de mana por turno a cada 5 litros mantidos além da pele base |$t$),
$t$Mesmo sem pele, o corpo continua funcional. Porém a dor nunca desaparece.

$t$, $t$Mesmo sem pele, o corpo continua funcional. Porém a dor nunca desaparece.

$t$), '', '')
  where name = 'Estigma do Sem-Pele' and campaign_id is null;
end
$do$;
