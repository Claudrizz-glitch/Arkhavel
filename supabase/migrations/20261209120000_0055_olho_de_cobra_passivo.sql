-- 0055 — Olho de Cobra: sem ativa. A passiva fica mais forte (+7 em todos os dados de Carisma).
-- Remove a Extração de Informação (eye_extract) e reescreve a descrição do item.
do $do$
begin
  perform set_config('request.jwt.claims', '{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.items set description =
'O Olho de Cobra é o olho esquerdo arrancado do Arcano do Diabo, ainda pulsando com vontade própria. Para usá-lo, o portador deve arrancar o próprio olho e encaixá-lo no lugar vazio. Não há ritual de adaptação: ou o olho aceita, ou o portador enlouquece no processo. Uma vez implantado, não pode ser removido sem consequências irreversíveis.

O Olho é passivo e age o tempo todo. Distorce a presença do portador, tornando sua figura hipnotizante e opressiva: +7 em todos os dados de Carisma. Além disso, o portador vê intenções, desejos e culpas como sombras sutis ao redor das pessoas — não pensamentos, mas impulsos reais.'
  where name = 'Olho de Cobra' and properties->>'mechanic' = 'olho_de_cobra';
end
$do$;

drop function if exists public.eye_extract(uuid, uuid, integer);
