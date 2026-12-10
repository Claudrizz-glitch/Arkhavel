-- Garra Difusa: definição geral (só percepção, perda de Sanidade). Máscara da Mentira: custo de Mana, escopo e passiva.
-- Números de Mana, alcance e tamanho são propostas do Claude, a confirmar pelo Mestre.
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);

  update items set description = $t$Um dedal de aço afiado, em forma de garra, usado na ponta do dedo. Seu poder só desperta se o portador **cortar** o alvo: é o corte aberto que sustenta o efeito.

### Depois do corte
Enquanto o corte persistir, o portador aplica ao alvo **uma** das três habilidades abaixo e pode alternar entre elas, com **uma definição por turno**.

| Habilidade | Efeito |
|---|---|
| Distorção | O portador escolhe **um estímulo específico** que o alvo percebe e define como ele passa a ser percebido. A regra vale só para aquele estímulo, uma por vez. Não pode ser algo contínuo ou inevitável para o alvo: ele precisa poder entrar em contato com o estímulo ou evitá-lo. |
| Eco | O alvo repete **um único sentido**, em ciclo, sobreposto ao que sente agora: imagens do que aconteceu sobre a realidade, sons sobre os sons reais, a dor se repetindo. |
| Ponto cego | Cria na visão do alvo uma região do tamanho de um humano adulto a 2 m, que acompanha o olhar dele. O que estiver ali deixa de ser visto. |

### Só percepção
Tudo o que a Garra faz acontece na percepção: o corpo do alvo e o mundo não mudam. Por isso nenhuma habilidade causa dano físico, ferimento, asfixia ou qualquer efeito de estado, e o alvo continua podendo agir normalmente com o corpo. Quando a percepção falsa o faz sofrer (dor, medo ou desorientação), ele perde **1d4 de Sanidade por turno** enquanto estiver exposto a ela, e o Mestre rola o **1d10 de efeitos de sanidade**.$t$
  where name = 'Garra Difusa';

  update items set description = $t$Uma máscara que não esconde o rosto: ela reescreve o que os outros percebem. Seu poder é a criação de ilusões, de dois tipos que **não funcionam do mesmo jeito**: a de aparência, que se veste, e a ilusão criada, que se conduz.

### Ilusão de aparência (passiva)
Enquanto vestir a máscara, o portador assume a aparência de um ser que matou, à sua escolha. Ela guarda a aparência de **todos** os seres que o portador matou e ele pode **alternar** entre elas, uma troca por turno. Não custa Mana e dura enquanto a máscara estiver vestida.

É uma ilusão **perfeita**: engana todos os sentidos do observador, a qualquer distância. Rosto, corpo, roupas, voz, cheiro, toque e peso aparente são os do ser escolhido, e quem encosta nele sente o corpo copiado. Ela copia **apenas o que os sentidos podem ser enganados a perceber**. Não copia poderes, feitiços, habilidades, memórias nem a força real: por baixo da aparência, o portador continua com o corpo e as capacidades que tem.

### Ilusão criada (ativa)
O portador cria uma imagem num ponto à sua vista e a conduz enquanto mantiver a concentração. Diferente da aparência, **ela é atravessável**: não existe fisicamente, então qualquer coisa que a toque passa por dentro dela.

**Escopo.** A ilusão pode ser qualquer ser, objeto, cenário ou fenômeno que o portador imaginar, desde que seja algo que se **percebe**. Ela engana **visão, audição e olfato**, mas não o tato: quem a toca a atravessa e descobre que é ilusão. Não tem massa, não empurra, não bloqueia passagem nem projétil, não ilumina e não causa dano; imita ações (andar, falar, atacar), mas só como imagem. Só **uma** ilusão por vez: ela some se o portador perder a concentração, ficar inconsciente ou trocar de ilusão. Quem a atravessa passa a saber que é falsa; os demais continuam enganados.

**Custo de Mana.** Criar a ilusão custa a soma dos itens abaixo, e mantê-la custa 5 de Mana por turno. Conduzi-la (mover, imitar ações) não custa nada.

| Item | Mana |
|---|---|
| Criar a ilusão (visual, até 2 m de lado, até 10 m do portador) | 10 |
| Audição | +5 |
| Olfato | +5 |
| Tamanho até 5 m de lado | +5 |
| Tamanho até 10 m de lado | +10 |
| Alcance até 30 m do portador | +10 |
| Manutenção | 5 por turno |

Ela decide quem **acredita** no quê: cópias para atrair golpes, paredes e fossos falsos, fumaça, vozes e passos vindos de outro ponto. Quem acredita pode reagir como se fosse real, e é nisso que o portador joga.$t$
  where name = 'Máscara da Mentira';
end
$do$;
