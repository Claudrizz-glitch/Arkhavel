-- 0056 — Velocidade por espécie e nome do mar.
-- Velocidade: +1 V a cada 5 níveis (Anões) e a cada 2 (Druídas), como diz a regra do site; Humanos e Profanos seguem a cada 4.
update public.progression_tables set speed_levels_per_point = 5 where slug = 'anao';
update public.progression_tables set speed_levels_per_point = 2 where slug = 'druida';

-- Nome do mar: "Águas de Gander" (como no mapa), não "Cander".
do $do$
begin
  perform set_config('request.jwt.claims', '{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.regions set description = replace(description, 'Águas de Cander', 'Águas de Gander') where description like '%Águas de Cander%';
  update public.regions set notes = replace(notes, 'Águas de Cander', 'Águas de Gander') where notes like '%Águas de Cander%';
end
$do$;
