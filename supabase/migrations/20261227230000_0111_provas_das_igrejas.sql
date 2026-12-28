-- Provas das Igrejas: só o Mestre lê e edita. Os textos ficam apenas no banco (o repositório é público).
create table if not exists public.blessing_trials (
  blessing_id uuid primary key references public.blessings(id) on delete cascade,
  description text not null,
  updated_at timestamptz not null default now()
);
alter table public.blessing_trials enable row level security;
revoke all on public.blessing_trials from anon, authenticated;
grant select, insert, update, delete on public.blessing_trials to authenticated;
create policy blessing_trials_master on public.blessing_trials for all to authenticated using (public.is_master()) with check (public.is_master());
create trigger touch_blessing_trials before update on public.blessing_trials for each row execute function public.tg_touch();
