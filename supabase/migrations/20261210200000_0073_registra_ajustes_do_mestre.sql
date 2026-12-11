-- Registro dos textos finais de Hermes de Cristal, Garra Difusa e Máscara da Mentira, como o Mestre ajustou no site.
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);

  update items set description = $t$Belas botas de couro negro, adornado com diamante, cria por mentalização degraus cristalinos fixos e independentes no ar imediatamente embaixo do pé do usuário, que se desfazem logo após um passo em outra superfície, o formato do degrau tende a ser retangular (80cmx60cm) porém se adapta ao ambiente, utilizando apenas espaço livre e se formando a partir do centro da sola$t$
  where name = 'Hermes de Cristal';

  update items set description = $t$Um dedal de aço afiado, em forma de garra, usado na ponta do dedo. Seu poder só desperta se o portador **cortar** o alvo: é o corte aberto que sustenta o efeito, enquanto o corte persistir e a garra estiver com sangue, o portador aplica ao alvo **uma** das três habilidades abaixo e pode alternar entre elas, com **uma definição por turno**, a definição deve ser feita sussurrando para a garra em sangue.

| Habilidade | Efeito |
|---|---|
| Distorção | O portador escolhe **um estímulo específico** que o alvo percebe e define como ele passa a ser percebido. A regra vale só para aquele estímulo, uma por vez. Não pode ser algo contínuo ou inevitável para o alvo: ele precisa poder entrar em contato com o estímulo ou evitá-lo. |
| Eco | O alvo repete referente aos últimos 5 turnos **um único sentido** que experienciou, em ciclo, sobreposto ao que sente agora: imagens do que aconteceu sobre a realidade, sons sobre os sons reais, a dor se repetindo. |
| Ponto cego | Cria na visão do alvo uma região com abertura horizontal de 15° que acompanha o olhar dele. O que estiver ali deixa de ser visto. |

Tudo o que a Garra faz acontece na percepção: o corpo do alvo e o mundo não mudam. Por isso nenhuma habilidade causa dano físico, ferimento, asfixia ou qualquer efeito de estado, e o alvo continua podendo agir normalmente com o corpo. Quando a percepção falsa o faz sofrer (dor, medo ou desorientação), ele perde **1d4 de Sanidade por turno** enquanto estiver exposto a ela.$t$
  where name = 'Garra Difusa';

  update items set description = $t$### Passiva
Enquanto vestir a máscara, o portador assume a aparência de um ser que matou, à sua escolha. Ela guarda a aparência de **todos** os seres que o portador matou e ele pode **alternar** entre elas, uma troca por turno. Não custa Mana e dura enquanto a máscara estiver vestida.

É uma ilusão **perfeita**: engana todos os sentidos do observador, a qualquer distância. Rosto, corpo, roupas, voz, cheiro, toque e peso aparente são os do ser escolhido, e quem encosta nele sente o corpo copiado. Ela copia **apenas o que os sentidos podem ser enganados a perceber**. Não copia poderes, feitiços, habilidades, memórias nem a força real: por baixo da aparência, o portador continua com o corpo e as capacidades que tem.

### Ativa
O portador cria uma ilusão num ponto de qualquer tamanho dentro do alcance, ele deve definir essa ilusão, não podendo alterar suas características depois, e pode a conduzir livremente enquanto mantiver a concentração. A ilusão pode ser qualquer ser, objeto, cenário ou fenômeno que o portador imaginar, desde que seja algo que se **percebe**. Ela engana **visão, audição e olfato**, mas não o tato: quem a toca a atravessa e descobre que é ilusão. Não tem massa, não empurra, não bloqueia passagem nem projétil, não ilumina e não causa dano; imita ações (andar, falar, atacar). Só **uma** ilusão por vez: ela some se o portador perder a concentração, ficar inconsciente ou trocar de ilusão.
Conduzi-la (mover, imitar ações) não custa nada.

| Item | Mana |
|---|---|
| Ilusão Visual | 20 |
| Ilusão Sonora | 10 |
| Ilusão Olfativa | 10 |
| A cada 5m de alcance adicionais | 20 |
| Manutenção | 5/turno |

$t$
  where name = 'Máscara da Mentira';
end
$do$;
