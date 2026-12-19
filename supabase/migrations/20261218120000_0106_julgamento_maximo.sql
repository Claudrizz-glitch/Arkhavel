-- O Julgamento: dano segue o compasso moral do portador, máximo de 10d20 (decisão do Mestre, 2026-12-18).
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.blessings set effect = 'Ao condenar alguém, aplica dano imediato conforme o compasso moral do próprio portador, que varia com ele. Máximo de 10d20.'
    where campaign_id is null and name = 'O Julgamento';
end
$do$;
