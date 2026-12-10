-- Garra Difusa enxuta: nenhuma habilidade causa dano físico; sem sensações internas.
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update items set description = $t$Um dedal de aço afiado, em forma de garra, usado na ponta do dedo. Seu poder só desperta se o portador **cortar** o alvo: é o corte aberto que sustenta o efeito.

### Depois do corte
Enquanto o corte persistir, o portador aplica ao alvo **uma** das três habilidades abaixo e pode alternar entre elas, com **uma definição por turno**. Nenhuma delas causa dano físico: só alteram o que o alvo percebe.

| Habilidade | Efeito |
|---|---|
| Distorção | Escolhe **um sentido** do alvo (visão, audição, olfato, paladar ou tato) e dá a ele **uma regra** que troca o que é sentido, uma por vez. Exemplos: o frio é sentido como calor; todas as pessoas parecem iguais; os passos soam como tiros. |
| Eco | O alvo repete **um único sentido**, em ciclo, sobreposto ao que sente agora: imagens do que aconteceu sobre a realidade, sons sobre os sons reais, a dor se repetindo. |
| Ponto cego | Cria na visão do alvo uma região do tamanho de um humano adulto a 2 m, que acompanha o olhar dele. O que estiver ali deixa de ser visto. |$t$
  where name = 'Garra Difusa';
end
$do$;
