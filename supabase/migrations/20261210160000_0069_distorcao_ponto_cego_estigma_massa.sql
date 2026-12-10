-- Garra Difusa (habilidades definidas), Máscara da Mentira (ilusão perfeita) e Estigma do Sem-Pele (massa e força).
-- Regras de FM/AA propostas pelo Claude, a confirmar pelo Mestre.
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);

  update items set description = $t$Um dedal de aço afiado, em forma de garra, usado na ponta do dedo. Seu poder só desperta se o portador **cortar** o alvo: é o corte aberto que sustenta o efeito.

### Depois do corte
Enquanto o corte persistir, o portador aplica ao alvo **uma** das três habilidades abaixo. Ele pode alternar entre elas, mas só pode fazer **uma definição por turno**. As três mexem apenas com o que o alvo **percebe**: o corpo dele continua o mesmo, mas reage ao que sente.

| Habilidade | Efeito |
|---|---|
| Distorção | O portador escolhe **um sentido** do alvo (visão, audição, olfato, paladar ou tato) e dá a ele **uma regra** que troca o que é sentido, de forma uma por vez. A regra vale para tudo o que o alvo sente por aquele sentido. O tato inclui as sensações internas. Exemplos: o frio é sentido como calor; todas as pessoas parecem iguais; os passos soam como tiros; o ar nos pulmões é sentido como um corpo estranho, e o alvo tosse sem parar (ver abaixo). |
| Eco | O alvo é obrigado a repetir **um único sentido**, em ciclo, ao mesmo tempo que sente o resto. Repete o último turno (6 segundos) daquele sentido e o sobrepõe ao que ele sente agora: imagens do que aconteceu sobre a realidade, sons sobre os sons reais, a dor se repetindo. A repetição é só sensação: não causa dano novo. |
| Ponto cego | Cria na visão do alvo uma região do tamanho de um humano adulto a 2 m, que **acompanha o olhar dele**. O que estiver ali deixa de ser visto, e o alvo não percebe que existe uma falha. Ele ainda ouve, cheira e sente o que está na região. |

### Limite: a Garra não afeta a Vida
Nenhuma habilidade da Garra causa dano à **Vida** nem mata. O que ela ataca é a mente: quando a percepção falsa atrapalha o alvo de forma contínua (como a tosse nos pulmões, uma dor que não passa ou um mundo onde ninguém se distingue), ele perde **1d4 de Sanidade por turno** e o Mestre rola o **1d10 de efeitos de sanidade**. As reações do corpo ao que é sentido (tossir, tropeçar, se encolher) são narrativas e não tiram Vida. A Distorção que impede o alvo de respirar normalmente também o impede de falar e de manter concentração, até o portador trocar a regra ou o corte fechar.$t$
  where name = 'Garra Difusa';

  update items set description = $t$Uma máscara que não esconde o rosto: ela reescreve o que os outros enxergam. Seu poder é a criação de ilusões. Toda ilusão da máscara é **perfeita**: engana todos os sentidos do observador (visão, audição, olfato, paladar e tato), não só os olhos.

### Ilusão de aparência (passiva)
Enquanto vestir a máscara, o portador cria sobre si a ilusão de um ser que matou, à sua escolha. Rosto, corpo, roupas, voz, cheiro, toque e peso aparente são os do ser escolhido, para qualquer observador e a qualquer distância. A ilusão copia **apenas o que os sentidos podem ser enganados a perceber**. Não copia poderes, feitiços, habilidades, memórias nem a força real: o portador continua com o corpo e as capacidades que tem.

### Ilusão criada (ativa)
O portador cria uma ilusão perfeita, perceptível por todos, num ponto à sua vista, com a forma e o tamanho que imaginar. Ela pode ficar parada ou se mover como o portador conduzir, enquanto ele mantiver a concentração. Quem a toca sente o que ela mostra (textura, calor, peso aparente), mas nada acontece de verdade: ela não tem massa, não empurra, não segura, não bloqueia e não causa dano. Ela imita o que se percebe, não o que a coisa faz.$t$
  where name = 'Máscara da Mentira';

  update items set description = replace(description,
$t$

A pele original jamais pode$t$,
$t$

### Massa e força
Quanto mais matéria o Sem-Pele mantém além da pele base, mais pesado e forte ele fica. O ganho conta só enquanto as camadas estão mantidas; se a manutenção falhar, o ganho some junto com elas.

| Massa mantida além da pele base | Ganho |
|---|---|
| A cada 5 litros | +1 de Força de Massa (FM) |
| A cada 10 litros | +1 rolagem do dado de AA nos ataques corpo a corpo (N×AA) |

O FM extra vale nos multiplicadores de impacto (arremesso, queda e investida contra um alvo). O peso e a resistência da massa seguem o material absorvido.

A pele original jamais pode$t$)
  where name = 'Estigma do Sem-Pele';
end
$do$;
