-- 0036 — Decisão do Mestre (2026-11-27): Druída comum também pode usar o Feitiço Elemental (as três manifestações).
-- Entre os feitiços gerais, só o Feitiço Elemental e a Ruptura são liberados para Druídas comuns.
-- Diverge do doc "Sistema Arcano", que ainda cita apenas druídicos harmônicos e manipulação de mana.

do $$
declare d text; n text;
begin
  d := pg_get_functiondef('public._spell_block'::regproc);
  n := replace(d, 'p_spell.category <> ''Técnica fundamental''', 'p_spell.category not in (''Técnica fundamental'', ''Feitiço elemental'')');
  n := replace(n, 'apenas feitiços druídicos harmônicos e a manipulação de mana', 'apenas feitiços druídicos harmônicos, a manipulação de mana (com a Ruptura) e o Feitiço Elemental');
  if n = d then raise exception '_spell_block diferente do esperado: nada foi alterado'; end if;
  execute n;
end $$;

update public.rule_topics
set body_md = replace(body_md, 'Druídas comuns usam apenas feitiços druídicos harmônicos e a manipulação de mana;',
  'Druídas comuns usam apenas feitiços druídicos harmônicos, a manipulação de mana (com a Ruptura) e o Feitiço Elemental;')
where campaign_id is null and slug = 'teste-de-feitos-magicos';

update public.races
set description = replace(description, 'acessando apenas os feitiços druídicos harmônicos.',
  'acessando apenas os feitiços druídicos harmônicos, a manipulação de mana (com a Ruptura) e o Feitiço Elemental.')
where slug = 'druida';
