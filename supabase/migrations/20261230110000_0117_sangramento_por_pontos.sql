-- A tabela usa pontos (25%, 50%, ...) em vez de faixas: o golpe vale o ponto mais próximo.
do $mig$
declare d text := pg_get_functiondef('public.part_damage(uuid,text,integer,text,boolean,text)'::regprocedure);
  nd text;
begin
  nd := regexp_replace(d, 'grade := case when sev then 6[^;]*;', 'frac := p_amount::numeric / cap;
        grade := case when sev then 6
          when limb then case when frac < 0.375 then 1 when frac < 0.625 then 2 when frac < 0.875 then 3 else 4 end
          else case when frac < 0.375 then 2 when frac < 0.625 then 3 when frac < 0.875 then 5 when frac < 1.25 then 6 when frac < 1.75 then 7 else 8 end end;');
  if nd = d then raise exception 'trecho_do_grau_nao_encontrado'; end if;
  execute nd;
end $mig$;
