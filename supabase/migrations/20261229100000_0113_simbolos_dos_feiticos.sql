-- Símbolo de cada feitiço: quatro pontos (A cima, B direita, C baixo, D esquerda) e seis retas.
-- Bits: 1 AB, 2 BC, 4 CD, 8 DA, 16 AC (vertical), 32 BD (horizontal). As diagonais indicam a família.
alter table public.spells add column if not exists sigil smallint check (sigil between 1 and 63);
create unique index if not exists spells_sigil_unico on public.spells(sigil) where campaign_id is null;

update public.spells s set sigil = v.sigil from (values
  -- sem diagonais: Manipulação de Mana e Aparatação
  ('Chamado',1),('Lealdade',3),('Aparatação Sanguínea',4),('Aparatação Perfeita',5),('Construtos de Mana',6),('Ruptura',7),('Reforço',9),('Granada',10),('Égide',15),
  -- vertical: gerais e elementais
  ('Lumus',16),('Gume',17),('Aspecto Elementar',18),('Restrição',19),('Sutura',21),('Locomotor',22),('Subtração',23),('Confundo',25),('Permuta',26),('Cruzeiro do Sul',27),('Ato Primordial',28),('Olhos de Medusa',29),('Armageddon',30),('Espinhos',31),
  -- horizontal: druídicos
  ('Voz da Natureza',32),('Sopro Curativo',33),('Benção Verdejante',35),('Transformação Parcial',37),('Passos Silvestres',38),('Ressurreição Selvagem',39),('Olhos da Floresta',41),('Fúria da Floresta',46),('Transformação Total',47),
  -- cruz: contratos
  ('Negação',48),('Salto de Fé',53),('Forjar',55),('Não Agressão',58),('Selamento',63)
) v(name, sigil) where s.name = v.name and s.campaign_id is null;
