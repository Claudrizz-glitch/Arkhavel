-- Profano: o contrato é ideia do jogador, discutido, modelado e aprovado pelo Mestre (regra oficial, dita pelo Mestre).
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.races set description = description || ' O contrato é ideia do jogador e deve ser discutido, modelado e aprovado pelo Mestre ao criar a ficha.'
    where slug = 'profano' and description not like '%aprovado pelo Mestre%';
end
$do$;
