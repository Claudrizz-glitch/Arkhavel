-- A Estrela sem tetos de repouso e metade; A Justiça com texto resumido (decisão do Mestre, 2026-12-15).
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update public.blessings set effect = 'Transfere Mana ou Vida entre o conjurador e aliados a até 10 m, até 20 por turno, com perda de 25% no caminho. Vida: o receptor recebe no máximo 20% da própria Vida máxima por turno.'
    where campaign_id is null and name = 'A Estrela';
  update public.blessings set effect = 'Modela o feitiço trocando dois atributos diretamente proporcionais, com um único ajuste por conjuração. Base: Mana e dano (metade ou o dobro de ambos) ou Mana e duração (metade ou o dobro de ambos, no máximo ×2 de duração). Específico: alcance, área ou duração por dano (aumentar tira dano 1 para 1; diminuir devolve só metade, no máximo ×1,5) e alvos (o dano total é dividido entre eles). Alcance mínimo de 1 m. Conjura qualquer feitiço do arsenal fora dos slots por +50% de Mana.'
    where campaign_id is null and name = 'A Justiça';
end
$do$;
