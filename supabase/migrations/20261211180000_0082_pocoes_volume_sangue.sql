-- Textos das poções resumidos, com o volume de sangue: o unicórnio tem 7,2 L (Menor de Vida 0,3 L, Maior 1,2 L; Mana Menor 0,6 L, Maior 2,4 L).
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.items set description = $t$Cura: 60 HP

### Refino
O sangue de um unicórnio (7,2 L) refinado por 10 horas rende 6 Poções de Vida Maiores (1,2 L cada) ou 24 Menores (0,3 L cada). Colete-o logo após a morte, em recipientes selados, e aqueça em fogo estável, nunca em chama comum.$t$
    where name = 'Poção de Vida Maior' and campaign_id is null;
  update public.items set description = $t$Cura: 15 HP

### Refino
10 horas: 24 Poções de Vida Menores (0,3 L cada) ou 6 Maiores por unicórnio (7,2 L). Mesmo processo da Maior.$t$
    where name = 'Poção de Vida Menor' and campaign_id is null;
  update public.items set description = $t$Restaura: 80 de mana

### Refino
O sangue de um unicórnio (7,2 L) refinado por 20 horas rende 3 Poções de Mana Maiores (2,4 L cada) ou 12 Menores (0,6 L cada). A temperatura é reduzida aos poucos para separar a magia da vida.$t$
    where name = 'Poção de Mana Maior' and campaign_id is null;
  update public.items set description = $t$Restaura: 20 de mana

### Refino
20 horas: 12 Poções de Mana Menores (0,6 L cada) ou 3 Maiores por unicórnio (7,2 L). Mesmo processo da Maior.$t$
    where name = 'Poção de Mana Menor' and campaign_id is null;
  update public.rule_topics set body_md = replace(body_md,
    '**Refino do sangue de um único unicórnio:** 10 horas produzem **6 Poções de Vida Maiores** ou 24 Menores; 20 horas produzem **3 Poções de Mana Maiores** ou 12 Menores.',
    '**Refino do sangue de um unicórnio (7,2 L):** 10 horas produzem **6 Poções de Vida Maiores** (1,2 L cada) ou 24 Menores (0,3 L); 20 horas produzem **3 Poções de Mana Maiores** (2,4 L cada) ou 12 Menores (0,6 L).')
    where slug = 'equipamentos-e-desgaste';
  update public.creatures set description = description || E'\n\nTem 7,2 L de sangue, a base do refino das poções (0,3 L por Poção de Vida Menor).'
    where name = 'Unicórnio' and description not like '%7,2 L%';
end
$do$;
