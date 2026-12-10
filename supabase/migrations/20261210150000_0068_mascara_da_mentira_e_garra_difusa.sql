-- 0068 — Máscara da Mentira (foco na criação de ilusões) e Garra Difusa (três habilidades após o corte; o ponto cego passou para cá).
do $do$
begin
  perform set_config('request.jwt.claims', '{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);

  update public.items set description = $t$Uma máscara que não esconde o rosto: ela reescreve o que os outros enxergam. Seu poder é a criação de ilusões.

### Ilusão de aparência (passiva)
Enquanto vestir a máscara, o portador cria sobre si a ilusão da aparência de um ser que matou, à sua escolha. Rosto, corpo e roupas parecem os do ser escolhido, a qualquer distância e para qualquer observador. A ilusão cobre só o que se **vê**: voz, cheiro, toque e peso continuam sendo os do portador, e quem o tocar sente o corpo real.

### Ilusão criada (ativa)
O portador cria uma imagem ilusória, visível para todos, num ponto à sua vista, com a forma e o tamanho que imaginar. Ela pode ficar parada ou se mover como o portador conduzir, enquanto ele mantiver a concentração. É só imagem: não tem massa, não toca em nada e não causa dano. Quem tentar tocá-la a atravessa e percebe que é ilusão.$t$
  where name = 'Máscara da Mentira' and campaign_id is null;

  update public.items set description = $t$Um dedal de aço afiado, em forma de garra, usado na ponta do dedo. Seu poder só desperta se o portador **cortar** o alvo: é o corte aberto que sustenta o efeito.

### Depois do corte
Enquanto o corte persistir, o portador aplica ao alvo **uma** das três habilidades abaixo. Ele pode alternar entre elas, mas só pode fazer **uma definição por turno**.

| Habilidade | Efeito |
|---|---|
| Distorção | O portador atribui uma regra a um sentido do alvo, uma por vez. Exemplos: o frio é sentido como calor, todas as pessoas parecem iguais, os passos soam como tiros. |
| Eco | O alvo é obrigado a repetir um único sentido, de forma simultânea com os demais. A experiência se repete e se sobrepõe ao que ele sente agora: imagens do que aconteceu sobre a realidade, sons sobre os sons reais, a dor se repetindo. |
| Ponto cego | Cria um ponto cego na visão do alvo: ele deixa de enxergar o que estiver nessa região. |$t$
  where name = 'Garra Difusa' and campaign_id is null;
end
$do$;
