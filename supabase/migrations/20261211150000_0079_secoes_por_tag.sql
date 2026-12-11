-- Tag principal (sem tag maior) separa uma seção na página; subtag só entra no filtro. Os grupos de hoje viram tags principais editáveis:
-- `builtin` guarda a chave que o código usa para encaixar cada card (equipamento, pocao, arcano; fundamental, geral, druidico, contrato, outro).
alter table public.tag_defs add column if not exists builtin text;
create unique index if not exists tag_defs_builtin_uq on public.tag_defs(scope, builtin) where builtin is not null;

-- tags soltas que apareciam como botões principais (Dano, AA, ...) saem da barra: agora principal = seção
update public.tag_defs set in_filter = false where parent is null and builtin is null;
update public.tag_defs set sort_order = sort_order + 100 where builtin is null;

insert into public.tag_defs(scope, title, parent, in_filter, color, sort_order, builtin) values
  ('itens','Equipamentos',null,true,'gold',0,'equipamento'), ('itens','Poções',null,true,'gold',1,'pocao'), ('itens','Itens arcanos',null,true,'gold',2,'arcano'),
  ('feiticos','Manipulação de Mana',null,true,'gold',0,'fundamental'), ('feiticos','Feitiços gerais',null,true,'gold',1,'geral'),
  ('feiticos','Feitiços druídicos',null,true,'gold',2,'druidico'), ('feiticos','Contratos gerais',null,true,'gold',3,'contrato'), ('feiticos','Outros',null,true,'gold',4,'outro')
on conflict (scope, title) do update set builtin = excluded.builtin, parent = null, in_filter = true, sort_order = excluded.sort_order;
