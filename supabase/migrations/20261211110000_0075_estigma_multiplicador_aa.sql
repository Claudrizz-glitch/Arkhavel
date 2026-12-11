-- N×AA passa a ser: rola o AA uma vez e multiplica por N (regra do Mestre, 2026-12-11).
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update items set description = replace(description, '+1 rolagem do dado de AA nos ataques corpo a corpo (N×AA)', '+1 no multiplicador do AA nos ataques corpo a corpo (N×AA)') where name = 'Estigma do Sem-Pele';
end
$do$;
