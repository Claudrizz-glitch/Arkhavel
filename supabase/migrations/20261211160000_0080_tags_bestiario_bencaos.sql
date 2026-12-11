-- Mesmo sistema de tags/seções no Bestiário e nas Bênçãos. Periculosidade I–V são subtags de Profanos.
alter table public.tag_defs drop constraint if exists tag_defs_scope_check;
alter table public.tag_defs add constraint tag_defs_scope_check check (scope in ('itens','feiticos','bestiario','bencaos'));
alter table public.creatures add column if not exists tags jsonb not null default '[]';
alter table public.blessings add column if not exists tags jsonb not null default '[]';

insert into public.tag_defs(scope, title, parent, in_filter, color, sort_order, builtin) values
  ('bestiario','Profanos',null,true,'wine',0,'profano'), ('bestiario','Animais',null,true,'emerald',1,'animal'), ('bestiario','Outras',null,true,'gray',2,'outra'),
  ('bestiario','Periculosidade I','profano',true,'wine',3,'per1'), ('bestiario','Periculosidade II','profano',true,'wine',4,'per2'),
  ('bestiario','Periculosidade III','profano',true,'wine',5,'per3'), ('bestiario','Periculosidade IV','profano',true,'wine',6,'per4'),
  ('bestiario','Periculosidade V','profano',true,'wine',7,'per5')
on conflict (scope, title) do nothing;
