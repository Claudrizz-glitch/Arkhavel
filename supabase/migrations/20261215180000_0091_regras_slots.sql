-- Tópicos de Regras: Slots de Feitiço e Slots de Itens e Carga (decisão do Mestre, 2026-12-15).
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  insert into public.rule_topics(campaign_id, slug, title, body_md, sort_order, status) values
  (null, 'slots-de-feitico', 'Slots de Feitiço', $t$O personagem conhece um **arsenal** de feitiços, mas só conjura os que estão em **slots**.

| Nível | Slots |
|---|---|
| 1 | 3 |
| 3 | 4 |
| 5 | 5 |
| 8 | 6 |
| 13 | 7 |
| 21 | 8 |

Não ocupam slot: a **Ruptura**, os feitiços concedidos por item e os contratos gerais.

### Trocar um slot
Em qualquer momento (repouso ou combate), um Teste de Feitos Mágicos com **CD 15**, mais **1 por troca** feita desde o último repouso. O repouso zera esse contador.

- **Sucesso:** o feitiço entra no slot e sai o escolhido.
- **Falha:** o feitiço é conjurado, não entra no slot, e o personagem sofre dano verdadeiro igual à **metade do custo base de Mana** do feitiço.

**A Justiça** conjura qualquer feitiço do arsenal fora do slot, pagando +50% de Mana.$t$, 9, 'published'),
  (null, 'slots-de-itens-e-carga', 'Slots de Itens e Carga', $t$### Itens arcanos
Os itens arcanos, **implantados inclusive**, ocupam slots.

| Nível | Itens arcanos |
|---|---|
| 1 | 1 |
| 5 | 2 |
| 13 | 3 |
| 21 | 4 |

### Equipamento
Duas mãos (arma ou escudo) e uma armadura.

### Mochila
A carga máxima é a **Força de Massa × 5 kg**. Passar dela deixa o personagem sobrecarregado; os efeitos ficam a critério do Mestre.

| Item comum | Peso (kg) |
|---|---|
| Adaga | 1 |
| Arco (com 20 flechas) | 2 |
| Lança | 2,5 |
| Espada Longa | 3 |
| Machado de Batalha | 4 |
| Escudo | 4 |
| Couro | 5 |
| Cota de Malha | 12 |
| Placas | 20 |
| Poção de Vida Menor / Maior | 0,3 / 1,2 |
| Poção de Mana Menor / Maior | 0,6 / 2,4 |
| Corda de 10 m | 2,5 |
| Saco de dormir | 3 |
| Odre cheio | 1,5 |
| Ração de 1 dia | 0,5 |
| Kit de cura | 1 |
| Tocha | 0,5 |
| 100 moedas | 1 |$t$, 10, 'published')
  on conflict do nothing;
end
$do$;
