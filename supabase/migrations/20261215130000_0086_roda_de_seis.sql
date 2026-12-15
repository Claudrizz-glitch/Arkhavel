-- Item arcano novo, aprovado pelo Mestre em 2026-12-15 (o doc ainda não o traz). Sem automação: os dados são rolados na mesa.
insert into public.items (name, kind, description, status, source)
select 'Roda de Seis', 'arcano', $t$Um cabo sem lâmina, com uma pequena roda de seis marcas encaixada na base. Ao girá-la, o portador rola 1d6 e o cabo se transforma na arma que sair.

| Arma | Dados e efeito (uma vez por giro) |
|---|---|
| 1. Sino Mudo | Sem dano. Ao tocar, todo som some em 10 m por 1 turno, para todos, inclusive o portador. Ninguém fala nem ouve. |
| 2. Adaga | 1d4, AA ×2, penetração 10. Ao acertar, marca o alvo: o próximo ataque de um aliado contra ele ganha +4 no acerto. |
| 3. Corrente | 1d4, AA ×2, alcance 5 m. Ao acertar, puxa o alvo até o portador ou prende um braço dele por 1 turno. |
| 4. Escudo | Mitiga 1d10. O portador recebe, no lugar de um aliado em até 3 m, um ataque já mitigado. |
| 5. Arco Suspenso | 1d4, AA ×2, penetração 5, alcance 30 m. A flecha para no ar e espera até 3 turnos. O portador a solta quando quiser, na mesma direção em que foi disparada. |
| 6. Machado da Sentença | 1d10, AA ×4. O portador lança o machado para o alto e marca um círculo de 2 m, a até 10 m. No início do próximo turno dele, o machado cai ali: acerto garantido e sem mitigação em quem estiver dentro, aliado ou não. |

### O giro
- Girar não custa Mana e só pode ser feito uma vez por turno.
- A roda só gira de novo depois que o efeito da arma atual for usado. Largar ou guardar o cabo não troca a arma.
- A bênção A Roda da Fortuna pode inverter o giro: 1 e 6, 2 e 5, 3 e 4.

### Limites
- Só pode haver uma flecha suspensa por vez. Ao ser solta, ela ainda precisa do teste de acerto, e some após 3 turnos. A roda pode girar enquanto ela espera.
- Com o machado no ar, o portador fica sem arma e só gira de novo depois que ele cair. A marca é visível para todos, não se move e qualquer um pode sair dela.
- A flecha e o machado somem depois do uso e não aceitam Lealdade.$t$, 'published', 'official'
where not exists (select 1 from public.items where campaign_id is null and name = 'Roda de Seis');
