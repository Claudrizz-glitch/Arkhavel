-- Harmonia só existe em feitiço druídico: nos demais, harmonic fica nulo (o editor gravava "não harmônico").
create or replace function public.spells_harmonic_only_druidic() returns trigger language plpgsql as $f$
begin
  if not coalesce(new.druidic, false) then new.harmonic := null; end if;
  return new;
end $f$;
drop trigger if exists spells_harmonic_only_druidic on public.spells;
create trigger spells_harmonic_only_druidic before insert or update on public.spells
  for each row execute function public.spells_harmonic_only_druidic();
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.spells set harmonic = null where not druidic and harmonic is not null;
end
$do$;
