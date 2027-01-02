-- Cards da campanha por seção: '' = Visão geral; 'comercio' = aba Comércio.
alter table public.campaign_cards add column section text not null default '';

do $mig$
declare d text; n text;
begin
  d := pg_get_functiondef('public.fork_campaign(uuid,text)'::regprocedure);
  n := replace(d, 'visible, sort_order, created_at)', 'visible, sort_order, created_at, section)');
  n := replace(n, 'cc.visible, cc.sort_order, cc.created_at', 'cc.visible, cc.sort_order, cc.created_at, cc.section');
  if position('cc.section' in n) = 0 or position('created_at, section)' in n) = 0 then raise exception 'fork_sem_alteracao'; end if;
  execute n;
end $mig$;
