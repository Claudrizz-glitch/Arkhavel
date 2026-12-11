-- Reforço: vale no dado da própria ação (acerto, feito, Carisma…), não em dano nem em disputas; acumula até 3, com custo dobrando.
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.spells set
    description = $t$Canalização de Mana no próprio corpo, que atribui +4 no dado de uma ação (acerto, feito, Carisma…). Vale só no dado da própria ação: não soma em dano nem em dados de disputa, como o do Salto de Fé. Reforços diferentes em uso simultâneo são permitidos, e o mesmo Reforço acumula até 3 vezes (+4, +8, +12), com o custo dobrando a cada acúmulo.$t$,
    mana_cost = 20,
    mana_cost_note = $t$1º: 20 · 2º: 40 · 3º: 80 (total 140)$t$
  where campaign_id is null and name = 'Reforço';
end
$do$;
