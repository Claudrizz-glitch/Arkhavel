-- Máscara da Mentira: aparência perfeita (todos os sentidos) x ilusão criada atravessável (visão, audição, olfato).
-- Alcance 30 m, tamanho 10 m e demais números da tabela são propostas do Claude, a confirmar pelo Mestre.
do $do$
begin
  perform set_config('request.jwt.claims','{"sub":"b2729a3a-03d5-4f48-80a8-4a10e261ba83","role":"authenticated"}', true);
  update items set description = $t$Uma máscara que não esconde o rosto: ela reescreve o que os outros percebem. Seu poder é a criação de ilusões, de dois tipos que **não funcionam do mesmo jeito**: a de aparência, que se veste, e a ilusão criada, que se conduz.

### Ilusão de aparência (passiva)
Enquanto vestir a máscara, o portador assume a aparência de um ser que matou, à sua escolha. É uma ilusão **perfeita**: engana todos os sentidos do observador, a qualquer distância. Rosto, corpo, roupas, voz, cheiro, toque e peso aparente são os do ser escolhido, e quem encosta nele sente o corpo copiado.

Ela copia **apenas o que os sentidos podem ser enganados a perceber**. Não copia poderes, feitiços, habilidades, memórias nem a força real: por baixo da aparência, o portador continua com o corpo e as capacidades que tem.

### Ilusão criada (ativa)
O portador cria uma imagem num ponto à sua vista e a conduz enquanto mantiver a concentração. Diferente da aparência, **ela é atravessável**: não existe fisicamente, então qualquer coisa que a toque passa por dentro dela.

| Regra | Como funciona |
|---|---|
| Sentidos | Engana **visão, audição e olfato**. O tato não: quem a toca a atravessa e descobre que é ilusão. |
| Alcance | Surge num ponto à vista do portador, até **30 m** dele. |
| Tamanho | Até **10 m** de lado, com a forma que o portador imaginar: pessoa, criatura, objeto, parede, fogo, escuridão aparente. |
| Condução | Fica parada ou se move com o portador guiando, na velocidade dele. Ela pode imitar ações (andar, falar, atacar), mas só como imagem. |
| Concentração | Só **uma** ilusão ativa por vez. Ela some se o portador perder a concentração, ficar inconsciente ou trocar de ilusão. |
| Sem efeito físico | Não tem massa, não empurra, não segura, não bloqueia passagem nem projétil, não ilumina e não causa dano. |
| Quem descobre | Quem a atravessa, ou a testa de outra forma, passa a saber que é falsa e a vê como imagem. Os demais continuam enganados. |

### O que ela faz bem
Ela não vence ninguém em combate, mas decide quem **acredita** no quê. Alguns usos: uma cópia do portador em outro lugar para atrair golpes e feitiços (que a atravessam e revelam o truque); uma parede ou um fosso falso que esconde uma porta ou um alvo atrás; um chão ilusório que esconde um buraco real; fumaça, escuridão ou criatura falsa para fazer o inimigo recuar; vozes e passos vindos de outro ponto. Quem acredita pode reagir como se fosse real, e é nisso que o portador joga.$t$
  where name = 'Máscara da Mentira';
end
$do$;
