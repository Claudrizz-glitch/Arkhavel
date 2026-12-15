-- Três feitiços gerais novos, aprovados pelo Mestre em 2026-12-15 (o doc ainda não os traz).
insert into public.spells (name, category, mana_cost, cd, range_text, duration_text, description, restrictions, status, source)
select v.name, 'Feitiço geral', v.mana, 12, v.alcance, v.duracao, v.descr, v.req, 'published', 'official'
from (values
  ('Sutura', 40, 'Toque', '1 turno',
   $t$Abre uma costura de até 2 m de comprimento em uma superfície inanimada, como parede, chão, porta ou baú, criando uma passagem de até 1 m de profundidade. Se a superfície for mais grossa, forma-se apenas um vão. Qualquer um pode atravessar ou colocar objetos enquanto a costura estiver aberta. Ao fechar, a superfície volta a ser inteira, sem marca, e tudo o que estiver no meio é empurrado para o lado mais próximo, sem sofrer dano. Não abre seres vivos, cadáveres, Forjados, itens arcanos, barreiras de Mana nem objetos vestidos ou empunhados por outra criatura.$t$,
   $t$Traçar a linha com o dedo sobre a superfície.$t$),
  ('Permuta', 30, '10 m', '',
   $t$O conjurador troca de lugar com um objeto que tenha a sua Lealdade. A troca é instantânea: ele leva apenas o que veste e carrega, sem outras criaturas, e o objeto aparece onde ele estava. Cada um mantém o movimento que tinha, então quem estava caindo continua caindo. Se não houver espaço livre para o corpo do conjurador no lugar do objeto, ou se o objeto estiver vestido, empunhado ou dentro de outra criatura, a troca não acontece.$t$,
   $t$Ter imprimido a própria Lealdade no objeto. A Lealdade Universal feita por outra pessoa não serve.$t$),
  ('Subtração', 40, 'Toque', '1 turno',
   $t$Retira uma única propriedade de um único objeto inanimado e sólido, de até 2 m e 100 kg. Só existem quatro opções. Som: o objeto não produz ruído. Peso: pode ser erguido e carregado como se não pesasse, mas não flutua, e qualquer golpe ou queda causa o dano normal dele. Atrito: a superfície fica escorregadia; em chão ou parede, vale para uma área de até 2 m por 2 m. Calor: o objeto quente volta à temperatura do ambiente, sem congelar. Nenhuma outra propriedade pode ser retirada, e a propriedade volta ao fim do turno. Não afeta seres vivos, Forjados ou cadáveres, nem qualquer parte do corpo ou o que estiver dentro dele, como órgãos, sangue e o ar dos pulmões. Também não afeta ar, gases, líquidos, Mana, feitiços, itens arcanos ou objetos vestidos ou empunhados por outra criatura. Nunca causa dano direto.$t$,
   $t$Tocar o objeto e dizer em voz alta a propriedade retirada.$t$)
) as v(name, mana, alcance, duracao, descr, req)
where not exists (select 1 from public.spells s where s.campaign_id is null and s.name = v.name);
