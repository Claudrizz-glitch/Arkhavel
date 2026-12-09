-- 0058 — Remove funções do banco que nenhuma tela, gatilho ou outra função usa mais.
-- draw_omen: o Mestre escolhe o presságio na tabela (sem sorteio).
-- add/edit/remove_modifier: modificadores deixaram de ser editados por tela. preview_level_change e _feat_tenths: sem chamadas.
drop function if exists public.draw_omen(uuid, text);
drop function if exists public._feat_tenths(integer);
drop function if exists public.add_modifier(uuid, text, numeric, integer, boolean, text, boolean);
drop function if exists public.edit_modifier(uuid, numeric, integer, text);
drop function if exists public.remove_modifier(uuid);
drop function if exists public.preview_level_change(uuid, integer);
