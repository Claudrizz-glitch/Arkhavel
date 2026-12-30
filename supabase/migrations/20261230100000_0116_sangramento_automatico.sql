-- O dano por parte já inicia o sangramento. Graus 7 e 8: corte na cabeça ou tronco que zera a parte de uma vez (7) ou a dobra (8).
do $mig$
declare d text := pg_get_functiondef('public.part_damage(uuid,text,integer,text,boolean,text)'::regprocedure);
  a text; b text;
begin
  a := 'else case when frac <= 0.25';
  b := 'when p_amount >= 2 * cap then 8 when p_amount >= cap then 7
          else case when frac <= 0.25';
  if position(a in d) = 0 then raise exception 'trecho_do_grau_nao_encontrado'; end if;
  d := replace(d, a, b);

  a := '''severed'', sev, ''grade'', grade, ''hp_before'', pool, ''hp_after'', after, ''dead'', after = 0);';
  b := a || '
      if grade is not null and ch.status = ''ativa'' then
        insert into character_bleedings(character_id, kind, grade, rate_percent, note, started_turn, last_applied_turn, started_by)
        select p_character, ''ferimento'', g.grade, g.percent,
          case p_part when ''cabeca'' then ''Cabeça'' when ''tronco'' then ''Tronco'' when ''braco_e'' then ''Braço esquerdo'' when ''braco_d'' then ''Braço direito''
            when ''mao_e'' then ''Mão esquerda'' when ''mao_d'' then ''Mão direita'' when ''perna_e'' then ''Perna esquerda'' when ''perna_d'' then ''Perna direita''
            when ''pe_e'' then ''Pé esquerdo'' else ''Pé direito'' end,
          c.current_turn, c.current_turn, auth.uid()
        from bleeding_grades g, campaigns c where g.grade = part_damage.grade and c.id = ch.campaign_id;
        res := res || jsonb_build_object(''bleeding'', true);
      end if;';
  if position(a in d) = 0 then raise exception 'trecho_do_resultado_nao_encontrado'; end if;
  d := replace(d, a, b);
  d := replace(d, 'g.grade = part_damage.grade', 'g.grade = (res->>''grade'')::int');
  execute d;
end $mig$;
