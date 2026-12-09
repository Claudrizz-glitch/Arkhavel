-- 0062 — O Eremita: lista do que é inibido (efeitos de feitiços e bênçãos; dano direto e contratos continuam valendo).
update public.blessings set effect = 'Em isolamento, sem aliados por perto, o portador se torna imune a efeitos em geral: condições, controle, ilusões, marcas, perda de turno, remoção de defesas, queimaduras e sangramentos mágicos, vindos de feitiços e bênçãos. Continua sofrendo dano direto. Contratos têm prioridade e não são impedidos.'
where name = 'O Eremita';
