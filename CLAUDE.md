# Arkhavel

Plataforma web do RPG Arkhavel (o nome "Sistema Arcano" foi aposentado no site, no repositório e no domínio em 2026-11-14;
o Google Doc de regras ainda se chama "Sistema Arcano"): Next.js 15 + TypeScript + Tailwind + Supabase (projeto `kgypkewdbrutorqrqjlt`).
Veja também `README.md` e `docs/` (DECISOES, ETAPA3, INSTALACAO).

## Fonte oficial (hierarquia de informação)
1. **Documento "Sistema Arcano" (Google Docs)** — fonte oficial de regras, mecânicas, raças, bênçãos, itens, bestiário,
   história, personagens e geografia.
   - ID: `1yBIkEPybUFlryVa_OJaEjDUpQyIX7jqfThKM59Api9A`
   - URL: https://docs.google.com/document/d/1yBIkEPybUFlryVa_OJaEjDUpQyIX7jqfThKM59Api9A/edit
   - O PDF local foi descontinuado: use sempre a versão mais recente do doc.
2. **Código-fonte** — implementação atual (o que existe e como funciona).
3. **Conversas anteriores** e `docs/DECISOES.md` — decisões do Mestre, pedidos e pendências.

### Regras de trabalho
- Não inventar regras ou lore. Não contradizer o doc sem apontar a divergência explicitamente.
- Diferenciar "regra documentada" de "funcionalidade implementada".
- Divergência doc × código: apresentar ao usuário ANTES de alterar qualquer coisa.
- Nunca editar o documento original nem substituí-lo por conteúdo de conversas.
- Para validar uma regra, reler o doc (ferramenta do Google Drive `read_file_content` com o ID acima; o resultado é grande —
  extrair `fileContent` para um arquivo no scratchpad e ler em partes). Imagens: `read_doc` (Google Docs API) lista `inlineObjects`.

## Estrutura do documento (seções na ordem)
Sinopse · Raças (Humano, Anão + variações, Druída + 7 tipos, Profano + periculosidade I–V, Forjado; tabelas de 21 níveis) ·
Bênçãos (regras + 22 em 6 grupos; a com emoji é a extra) · Inventário (armas, defesas, poções, sangue de unicórnio) ·
Mapa (+ imagem) · Economia · Combate (sanidade, regeneração, prioridade, XP, queda, sangramento, Força de Massa, explosões,
velocidade) · Bestiário (11 biomas com flora/fauna/criaturas; profanos por periculosidade I–V) · Itens Mágicos (16, incl.
Baralho Arcano e Semente da Natureza/Druída Puro) · Arcanismo (feitos mágicos, manipulação, aparatação, gerais, elementais,
druídicos, contratos) · seções com instrução de exportação (abaixo).

### Seções do doc com destino definido no site
| Seção do doc | Destino indicado no próprio doc |
|---|---|
| (FICHAS DE JOGADOR PARA IMPORTAÇÃO) — Adamastor, Jorge, Barbosa, Maxssimus, Rumpelstiltskin | Fichas de jogador da campanha |
| Roteiro | Diário **por sessão** (página /campanha/[id]/diario): roteiro privado do Mestre e, em cada sessão iniciada, anotações do grupo (públicas) e do Mestre (privadas). Decisão do usuário em 2026-11-16, no lugar do diário por dia |
| Notas | **Enredo** (Meu painel → Enredo): anotações privadas do Mestre, independentes de campanha (tabela plot_notes; a aba "Anotações" da campanha foi removida em 2026-11-14) |
| Personagens — Mago, Kael, Morte, Força, Torre, Enamorados, Julgamento, Louco | Fichas de NPC |

### Imagens
- As imagens do doc foram extraídas e otimizadas em `public/img/` (fonte: o próprio doc):
  `mapa-arkhavel.webp` (card Mapa em /regras), `roteiro/sessao1-*.webp` (Roteiro, 1ª sessão),
  `retratos/<jogador>.webp` (5 fichas de jogador) e `retratos/npc-*.webp` (8 NPCs; Louco tem 2).
- A pasta `BaralhoArcano/` (imagens de cartas) **não tem relação com o site**: ignorar sempre. O único "Baralho Arcano" do projeto é o item arcano descrito no doc.
- Retratos de jogadores e NPCs existem só dentro do doc (não há cópia local).
- Arquivos originais são grandes: otimizar (ex.: WebP) antes de colocar em `public/`.

## Calendário (decisão do usuário, 2026-11-14)
Anos contados desde o Clube de Tarot e a criação da Capital (ano 0). O ano começa no Inverno (Inverno, Primavera, Verão, Outono;
90 dias cada). Grande Eclipse no 1º da Primavera dos anos 0, 22, 44… A campanha "O Eclipse" começou no dia 69 do Inverno do ano 44
(22 dias até o Eclipse). Roteiro: 1ª sessão 69, 2ª sessão 71, amanhecer do dia 72.

## Regras decididas (2026-11-14)
- Teste de Feitos Mágicos: abaixo da CD, custo de mana sobe proporcionalmente até 2× com 1 no dado (cast_spell / featCost).
- Druída comum: feitiços druídicos harmônicos + manipulação de mana (categoria "Manipulação de Mana", que inclui a Ruptura; renomeada na migração 0037) +
  Feitiço Elemental (decisão de 2026-11-27, migração 0036; o doc ainda não cita o Elemental). Druída Puro: tudo.
- Profano: +5 no dado de feitos ao pé da letra (pior resultado = 6, nunca paga 2×).
- Bênção Completa (Arcanos e Bispos): character_blessings.complete; não ocupa slot nem tem limite; grant_blessing(p_complete).
- NPCs do doc: os antigos Arcanos do Clube de Tarot são nível 0; só o Mago e o Louco estão vivos. Kael (Forjado) está vivo, nível 19.

## Banco
Migrações versionadas em `supabase/migrations/` (a partir da 0014); scripts de dados em `supabase/data/`.
Fichas de jogador ficam com o Mestre (`kind='mestre'`, `player_template=true`) até serem importadas para um jogador
(`assign_sheet_to_player`). Retratos: bucket `portraits` (pasta `<campaign_id>/`) ou caminhos `/img/...`.

## Onde fica cada coisa no site (2026-11-13)
- A página pública de feitiços chama-se **Arcanismo** (`/arcanismo`; `/feiticos` redireciona).
- Não existe mais "Gerenciar sistema" (removido em 2026-11-27): o conteúdo oficial é editado nas próprias páginas;
  rascunhos, arquivados e criaturas secretas ficam no botão da barra do Mestre. `/painel/sistema` redireciona.
- **Turnos** (`/campanha/[id]/turnos`): tempo (turnos, horas, dias) + combate. `/tempo` e `/combate` redirecionam.
- Fichas: 3 estados (pendente, ativa, morta); Excluir apaga; mortas podem ser revividas.
- Ruptura é concedida automaticamente a toda ficha que não seja anão (trigger `grant_ruptura`).

## Itens arcanos — Fase 1 (2026-11-14)
Mecânica em items.properties.mechanic: pocao, semente, baralho_arcano, manto, olho_de_cobra (+ filho_do_sol).
RPCs: use_item, weapon_hit (golpe > 5x o dano máximo quebra arma comum), set_cloak (custo por turno no advance_turn).
Baralho: trigger item_grants e teste 15 + 1d6 no cast_spell.
Orbe, Máscara, Sapato e Moeda: painéis de registro (trinket_action; mechanics orbe, mascara, moeda, sapato). O Orbe só registra nomes: não tira fichas de jogo.

## Itens arcanos — Fases 2 e 3 (2026-11-15)
Só o Mestre aciona; o jogador apenas vê o painel. Estado de cada item em character_items.state.
- espada_carmesim (crimson_attack / crimson_rupture; brilho de 2 turnos = 12 s, sem piso de CD), fio_bifurcado (dagger_action),
  estigma (stigma_action; manutenção por turno), coracao_rubro (heart_action; regeneração x multiplicador no advance_turn).
- Queimadura: character_bleedings.kind = 'queimadura' (flat_damage, turns_left), RPC add_burn; aplicada a cada turno.
- elmo_imortal (helm_action: ponto / mitigar / retornar / revanche / encerrar; 'retornar' restaura TODAS as fichas e volta o turno),
  ovelha_lobo (wolf_action; média via character_modifiers.hp_bonus), bau_mirral (chest_action; selada não pode morrer).
- Fotos de fichas em sheet_snapshots (sem acesso direto; só funções do banco).

## Diário por sessão (2026-11-16)
Tabelas sessions (pública para membros depois de iniciada) e session_gm (roteiro e anotações do Mestre). RPCs: session_draft_save,
session_start, session_gm_save, session_public_save. A tabela day_notes ficou sem uso (dados migrados para as sessões 1 e 2).
ATENÇÃO: o banco, chamado pelo site, recusa DELETE/UPDATE sem WHERE dentro das funções — sempre usar "where true" em tabelas temporárias.

## Edição na campanha (2026-11-28, migração 0043)
O Mestre edita tudo dentro da campanha (components/CampaignEdit.tsx e CombatTime.tsx): nome e descrição; data e hora
(set_campaign_clock desloca o início do calendário, sem passar turnos nem regenerar); contador de turnos da sessão
(set_session_turn muda sessions.start_turn); sessões (session_edit / session_delete); combates (encounter_edit, reabrir,
excluir, adicionar/tirar/editar participante); cards livres da campanha e de cada sessão (tabela campaign_cards,
visíveis ou só do Mestre). Campos novos da campanha devem nascer editáveis pelo Mestre na própria tela.
O card "Configurações" saiu (2026-12-07): regeneração e limites aparecem em "Estado da campanha" e se editam no mesmo ✎.

## Duplicar campanha (2026-11-29, migração 0044)
fork_campaign(campanha, nome): só o Mestre. Cria uma campanha nova e independente no ponto atual (usada para os dois presentes
do eclipse): mesmos membros; fichas com Vida, Mana, Sanidade, itens e estado, bênçãos, feitiços, contratos, modificadores,
sangramentos e absorções; relógio e turno; sessões com roteiro; cards; combates com participantes. Não copia action_log nem
sheet_snapshots (apontam para as fichas originais). Conteúdo com campaign_id (itens, feitiços etc.) não é copiado: as fichas
copiadas usam os mesmos registros. Botão "⧉ Duplicar" no cabeçalho da campanha (DuplicateCampaignButton).

## Combate na Visão geral (2026-12-07, migração 0049)
A aba Turnos saiu (rotas antigas redirecionam). Tempo no topo da campanha (HeaderTime); combate na Visão geral
(CampaignCombat): "Iniciar combate" abre o formulário em janela; cada participante tem dano, cura, Mana, feitiço e
"Vida máx." (CombatQuick; adjust_max_hp). Fichas de criatura: raça profano, nível 14, Vida ajustada por modificador;
ataques e brecha em special_combat_notes.

## Membros e defesas (2026-11-16)
remove_member(campanha, usuário): só o Mestre; as fichas do jogador voltam ao Mestre como reservadas. defense_wear: armaduras e
escudos perdem 1d4 de mitigação por uso (estado em character_items.state.mit). Todas as lacunas de regra (rule_gaps) estão resolvidas.

## Turno da sessão (2026-11-16)
campaigns.current_turn é absoluto e move o calendário. O "turno N" mostrado no site é relativo à sessão atual:
current_turn − sessions.start_turn (campaignContext devolve sessionStart / sessionTurn / sessionNumber). Iniciar uma sessão
zera o contador mostrado e NÃO mexe no calendário: a sessão começa do mesmo ponto em que a anterior parou.

## Início da campanha (2026-11-14)
create_campaign(nome, descrição, estação, dia, ano, segundos do dia): o Mestre define data e hora de início. Modelo fixo: Inverno,
Primavera, Verão, Outono (90 dias cada); ano 0 = Clube de Tarot e criação de Arkhavel; Eclipse a cada 22 anos, antes e depois do ano 0.

## Páginas públicas (2026-11-27)
- /racas não mostra o Forjado: ele aparece em /arcanismo, dentro do contrato Forjar (ForgedSpec; dados de races/progression_rows).
  O registro da raça continua existindo (fichas, NPC Kael). /racas/forjado redireciona para /arcanismo#forjar.
- Aparatação (2 formas) e Feitiço Elemental (3 manifestações) são feitiços gerais agrupados num card cada; no banco e nas
  fichas cada manifestação continua um registro separado.
- Filtros (FilterList): todos começam marcados e o usuário desmarca; busca e filtros rodam no navegador.
- Desempenho: páginas públicas são estáticas (publicClient sem cookies, revalidate 60 s; refreshPublicContent ao salvar); SiteHeader é client; middleware só consulta sessão em /painel e /campanha; vercel.json fixa a região
  gru1 (mesma do Supabase, sa-east-1). Não usar cookies nas páginas públicas, senão elas voltam a ser dinâmicas.

## Edição na própria página (2026-11-27)
O perfil is_master edita direto nas páginas públicas (src/components/edit/): ✎/🗑 em cada card (ContentEditor em modal),
AddBar para criar conteúdo, EditableText (tabela page_texts) para títulos/textos fixos e cards livres (page_blocks,
componente PageBlocks). Campos livres: coluna extra_fields. Raças: tags em races.traits e races.hidden oculta o card
(raça não é criada nem apagada pelo site). Os controles são só interface; a segurança é o RLS (migração 0038).
Toda página pública nova deve incluir PageBlocks e pageTexts. Campanha e painel não mudaram.

## Bênçãos, itens e visão do jogador (2026-11-27)
- Sem "exceção do Mestre" nas bênçãos: máx. 5 fragmentadas (por direito de nível) + extras de grupo (naturalmente até 2);
  Completas sem limite. Diverge do doc, que cita exceções por contratos. grant_blessing ignora p_override. Kael mantém as
  22 concedidas antes da regra.
- Texto da Bênção Completa: tabela blessing_complete (Mestre e dono de ficha que a tem como Completa); forma final em
  blessing_final (só Mestre). **O repositório é público: nunca colocar esses textos em arquivos, migrações ou testes.**
  Escrever com palavras próprias, sem copiar o doc. Edição pelo botão ☀ em /bencaos.
- Restrições de itens valem só para o JOGADOR (discard_item recusa estigma, coracao_rubro, ovelha_lobo, olho_de_cobra,
  bau_mirral e consumidos). O Mestre remove e altera tudo (revoke_item, gm_edit_item).
- Ver como jogador na campanha (src/lib/preview.ts, cookie ver_como): o banco segue respondendo como Mestre, então TODA
  página de /campanha precisa filtrar por `role`/`preview` (visibleSheets). useRpc bloqueia gravações nesse modo.

## A Ovelha e o Lobo — rework do Mestre (2026-11-27, migração 0040)
Diverge do doc (que mantém a versão antiga; não editar o doc sem pedido). Vidas máx. somadas e divididas (para baixo);
cada ataque soma floor(acumulado/2) de dano verdadeiro e todo dano acumula; golpe dividido com o lobo conta como um.
Sanidade: 1d10 ao iniciar, +1d10 só se interromper (sem dado extra pela marca no Lobo); sacrificar Marca devolve 1d10.
Marcas acumulam: Predação = 10% do último adicional; Vigor = 10% da Vida máx. do alvo. Dados são rolados na mesa.
Textos de item com "### " são exibidos com Markdown (ItemText).

## Baralho Arcano (2026-11-28, migração 0041)
Os presságios ficam só em item_secrets (RLS: Mestre); nunca em items.properties, descrições, histórico ou arquivos novos.
A tabela aparece só para o Mestre, junto do baralho na ficha de quem o tiver e no card em /itens (OmenTable).
Sem sorteio no site (decisão do Mestre): ele consulta a tabela e escolhe o presságio. draw_omen foi removida (migração 0058).
A tabela é agrupada por tipo (campos group/verdict de cada carta, na ordem gravada). Os textos foram reescritos para a
campanha e existem só no banco (o doc mantém os antigos).

## Nomes dos grupos de bênçãos (2026-11-28)
Exibidos por tipo de build (src/lib/blessing-groups.ts): I Feitiçaria, II Ofensiva, III Suporte, IV Sorte e Sobrevivência,
V Domínio, VI Anulação. No banco continua I–VI. Nomes criados no site; o doc usa os números.

## Tags, regras e lore (2026-11-28)
- Tags de feitiços e bênçãos (components/Tags.tsx): só o básico de valor fixo (Mana, CD, alcance, duração, dano, cura/proteção,
  recarga). Tudo que escala ou varia fica no texto, completo. Ao reescrever, nenhum dado pode se perder.
- Regras no topo das páginas: cards em page_blocks com page 'bencaos-regras' e 'arcanismo-regras'. Sinopse: rule_topics 'sinopse'.
- Lore geral (Regras) é separada da lore de campanha: a conspiração e as datas da campanha ficam na descrição de "O Eclipse".
- O Mestre declarou que o conteúdo do SITE é o correto quando difere do doc.

## Ícone e cards (2026-11-14)
Ícone do site: emblema do eclipse dourado (public/icon.png, apple-icon.png, favicon.ico, declarados no layout.tsx porque o
apóstrofo do caminho "MVP's" quebra o carregador de ícones do Next; original em public/img/emblema.webp).
Cards grandes: componente Collapsible (limite de ~26 rem, fade e botão "Mostrar tudo/Recolher"; só aparece se o conteúdo passar do limite).
Já aplicado em Card (ui.tsx), tópicos de /regras, Enredo (NotesManager) e cards de texto da ficha (SheetTextCards).
Grades de cards (2026-11-27): cards curtos (raças, início, bênçãos, listas de fichas) com a mesma altura em cada linha;
catálogos e a ficha (alturas muito diferentes) usam o componente Masonry, num único bloco contínuo.
Limite (2026-12-07): cards recolhem com "Mostrar tudo" só se passarem do limite por mais de 160 px (Collapsible). O Masonry
usa a altura real: ao abrir um card, os seguintes vão para a coluna com espaço. O Mestre recusou cards em largura total e
rolagem dentro do card: manter duas colunas com "Mostrar tudo". Não usar `grid items-start` em grade de
cards: deixa buracos entre as linhas.

## Profanos e subcategorias de NPC (2026-12-07, migração 0050)
- Todo profano segue a tabela do Profano (máx. 83 de Vida no nível 21): para mais Vida, aumentar o nível, nunca somar
  modificador de Vida. Periculosidade e habilidades principais vêm do contrato; habilidades de contrato podem passar da
  tabela (ex.: Retornado faminto ganha +15 de Vida por refeição).
- Contrato de cada profano: creatures.contract / contract_name (editável no card do Bestiário; textos só no banco).
  create_npc_sheet com p_creature copia o contrato para a ficha e grava characters.creature_id; sem criatura
  ("Original"), o Mestre escreve um contrato único.
- Druída Puro: variante disponível só na criação de NPC; convert_progression sempre dá a Semente da Natureza consumida.

## Animais (2026-12-07, migração 0051)
Categorias do bestiário: profano e animal (antes "fauna_flora"). Animal não tem periculosidade nem ficha: tem Vida base
(creatures.base_hp) e peculiaridade, editáveis no card. Em combate entram por encounter_animals (bloco "Animais", só do
Mestre, fora da ordem de iniciativa); regeneram com a regra da campanha quando o tempo passa (trigger animals_regen).
Na tela de Fichas a seção das fichas profanas chama-se "Criaturas" (só esse título; pedido do Mestre).

## Pets (2026-12-07, migração 0052)
Animal (com Vida base) ou profano do bestiário anexado a uma ficha: character_pets, card "Pets" na ficha, separados em
Animais e Profanos. Pet profano tem nível (migração 0053) e segue a tabela do Profano: Vida máxima só muda pelo nível;
o contrato aparece só para o Mestre. O dono só vê; só o Mestre
adiciona, renomeia, remove, causa dano, cura e muda a Vida máxima (pet_add / pet_edit / pet_remove). Regeneram com a regra
da campanha (trigger animals_regen), menos abatidos (0) e em ficha morta. São copiados ao duplicar a campanha.

## Dano dos animais (2026-12-07, migração 0054)
creatures.damage (texto curto, editável no card; vazio = não luta). Valores propostos pelo Claude a pedido do Mestre; o
Erumpente tem grande dano na explosão (3d20, a "catastrófica" da tabela de explosões). Aparece no bestiário, no combate
e no pet. O site não rola nem aplica sozinho.

## Olho de Cobra e velocidade (2026-12-09, migrações 0055 e 0056)
- Olho de Cobra só tem a passiva: +7 em todos os dados de Carisma e a visão de intenções, desejos e culpas. A Extração de
  Informação (eye_extract) foi removida a pedido do Mestre; o doc ainda traz a versão antiga (+5 e a ativa).
- Velocidade (V) começa em 1 m/s; +1 V a cada 4 níveis (Humano, Profano, Forjado, Druída Puro), a cada 5 (Anão) e a cada 2
  (Druída), em progression_tables.speed_levels_per_point. Regra do tópico "Movimentação e Velocidade".
- O mar chama-se "Águas de Gander" (a Taiga dizia "Cander").
- Migração 0058 removeu funções sem uso: draw_omen, _feat_tenths, add/edit/remove_modifier e preview_level_change. No código saíram
  PlayerEditForm, Notice, TopNav, requireGm, elapsed, campaignDays, averageDice e maxDice.

## Decisões da caça a exploits (2026-12-09, migração 0060)
- Contratos têm prioridade sobre bênçãos. Animais não dão XP (não têm Mana). A mitigação vale pela região atingida.
- A Estrela paga metade do custo base do feitiço (sem alterações). Eremita: imunidade a efeitos em geral, mas sofre dano.
- Orbe de Selamento: sela sem limite, libera um ser por vez com intervalo. Sopro Curativo: estanca como cauterização.
- Transformação Total: status do animal; dano de morte só desfaz a forma. Granada: 1d10 a cada 20 de Mana.
- Filho do Sol: +1d4 a cada 40 de Vida PERDIDA no estado atual (sheet.max_hp − hp_current), não o total sacrificado.
- Salto de Fé (migração 0061): CD 12 e depois disputa de 1d20. Corpo inconsciente: superar o dado; consciente: superar por 3 ou mais.
  Se o conjurador tem nível menor que o dono do corpo e o salto der certo, o corpo inconsciente acorda (leitura do Claude, a confirmar).
  A diferença de nível se resolve com Negação. Aparatação Perfeita: CD +1 a cada 10 m além do alcance base (base ainda não registrado).
  Orbe de Selamento: intervalo mínimo de 1 turno entre liberações.
- O Eremita (0064/0065): sem aliados em 10 m, anula efeitos de feitiços e bênçãos por 20 de Mana cada (acumula; 5 efeitos = 100);
  não anula dano direto; contratos têm prioridade. Elmo Imortal: o retorno é um checkpoint do mundo, os usos diários voltam junto.
- Explosões ganharam área (raio, proposta do Claude): pequena 1 m, média 2, grande 3, massiva 4, catastrófica 5. Erumpente: 5 m.
  Dano por distância (0066): cheio até metade do raio, metade (para baixo) até a borda, nada fora; rolado uma vez.

## Itens em tabela (2026-12-10, migração 0067)
Itens cujos dados ficam melhores em tabela usam Markdown na descrição (ItemText detecta "### " ou linhas "|"): Fio Bifurcado
(acúmulos por caminho), Coração Rubro (HP perdido x multiplicador; fases), Estigma do Sem-Pele (custos de mana) e Garra Difusa
(habilidades). Só onde a tabela apresenta melhor; textos corridos continuam como estão.

## Regra do AA e tags livres (2026-12-11, migrações 0074 a 0076)
- N×AA = rola o AA UMA vez e multiplica por N (antes rolava N vezes e somava). Decisão do Mestre; vale em combat.ts, no subtítulo
  de /itens (page_texts itens.subtitulo) e no Estigma do Sem-Pele (+1 no multiplicador a cada 10 L).
- Itens e feitiços têm `tags` (jsonb: título, cor e texto) criadas no editor (TagEditor; presets em lib/tags.ts). Dano, mitigação, AA,
  penetração e alcance de itens são tags. As colunas ficam no banco: as tags "Dano" e "Mitigação" (ex.: 1d6) preenchem damage_dice_* e
  mitigation_dice_* ao salvar, porque weapon_hit e defense_wear leem as colunas.
- Tabela tag_defs (scope itens/feiticos): por tag, tag pai (subtag), se entra nos filtros e cor. Botão "Barra de filtros" (TagManager): mexe só nos botões da barra "Mostrar" (in_filter, pai, cor); NUNCA apaga a tag dos cards (decisão do Mestre).
  Tag principal (sem tag maior) = seção da página (tagLayout em lib/tags.ts; ordem = sort_order, reordenável no TagManager; tag nova entra no fim);
  subtag só entra no filtro. Os grupos antigos (Equipamentos, Poções, Itens arcanos, tipos de feitiço) são tags principais com
  tag_defs.builtin (chave do código, migração 0079; o mesmo sistema vale em Bestiário e Bênçãos, escopos bestiario/bencaos, migração 0080: criaturas e bênçãos têm `tags`; Periculosidade I–V são subtags de Profanos e quem não tem periculosidade só aparece em Profanos): o Mestre renomeia, reordena, recolore e mexe como nas outras. Tag sem definição fica fora da barra.
  Subtags só aparecem no filtro com a tag maior marcada (FilterList: opções com pai). Em /arcanismo, Harmônico e Não harmônico são
  subtags de Feitiços druídicos (feitos no código, não em tag_defs).
- /itens é separada em seções: Equipamentos (armas, armaduras e escudos), Poções e Itens arcanos. O Mestre recusou filtros de ordenação.

## Poção, Regras e Raças (2026-12-11, migração 0081)
- Poção de Vida Maior cura 60 (vale 4 Menores de 15); ajustada no item, na regra "Equipamentos e Desgaste" e no doc.
- /regras mostra os cards inteiros (sem "Mostrar tudo": é exceção ao limite de altura). /racas mostra todas as raças com tudo de uma vez
  (RaceDetail: descrição, variantes e tabelas), com índice no topo; /racas/[slug] continua existindo.

## Barra fixa e poções (2026-12-11, migração 0082)
- A barra do site é fixa (sticky) em todas as páginas. O cabeçalho (título, definição, botões do Mestre) rola normalmente; só a barra de
  busca e filtros (StickyBar, dentro do FilterList) prende embaixo da barra do site ao descer e volta ao lugar no topo. Os grupos de filtro
  se chamam "Categoria" (Itens, Arcanismo, Bestiário) e "Grupo" (Bênçãos), não "Mostrar". Os cards de regras do topo ficam no cabeçalho.
- Unicórnio: 7,2 L de sangue. Vida Menor 0,3 L, Vida Maior 1,2 L, Mana Menor 0,6 L, Mana Maior 2,4 L (proporções do Mestre). O doc ainda não traz os litros.
- Todo login abre /painel (AuthForm ignora ?next=; decisão do Mestre). Âncoras (#tópico) em Regras e Raças param logo abaixo das barras presas
  (StickyBar publica --sticky-offset; html usa scroll-padding-top com ele).
- Fio Bifurcado (migração 0083): acúmulos = almas humanas, de 1 a 100 (marcos 1, 10, 50, 60, 70, 80, 90, 100: os antigos ÷ 5); dagger_action limita a 100.
  Manto Espectral: Presença falsa é passiva no texto. Hierofante: a ordem é obrigatória, mas o afetado segue consciente e pode agir sem interferir nela.

## Reforço escalável (2026-12-11, migração 0084)
Reforço vale no dado da própria ação (acerto, feito, Carisma…), nunca em dano nem em disputas (ex.: Salto de Fé). Acumula até 3 vezes (+4, +8, +12); custo dobrando: 20, 40, 80. CD 15, 1 turno. Escolha do Mestre (opção "dobrar + teto de 3"); o doc ainda traz a versão antiga.

## Contrato do profano de jogador (2026-12-15, migração 0087)
Regra oficial do Mestre: o contrato é ideia do jogador e deve ser discutido, modelado e aprovado pelo Mestre ao criar a ficha. Ao montar ficha de profano de jogador, nunca inventar o contrato: propor com o jogador e esperar a aprovação. Texto na descrição da raça Profano.

## Slots de feitiço (2026-12-15, migração 0089)
Arsenal = todos os feitiços da ficha; só os em slot (character_spells.slotted) são conjuráveis. Slots: 1 no nível 1, +1 nos níveis 3, 5, 8, 13 e 21 (spell_slots / domain/slots.ts; tabela do Mestre de 2026-12-27, migração 0108; o doc ainda traz 3 a 8). Sem slot: Ruptura, feitiços de item (note "Concedido pelo ...") e contratos gerais. Feitiço novo ocupa slot livre (trigger spell_autoslot; a cópia de campanha também, mas pode mudar quais ficam em slot). Troca (spell_swap): Teste de Feitos Mágicos CD 15 + 1 por troca simultânea além da primeira (p_count; migração 0109); sucesso troca; falha = recuo de metade do custo base em dano verdadeiro e o feitiço é conjurado sem entrar no slot (cast_spell p_forced). spell_slot_gm: ajuste direto do Mestre. A Justiça conjura fora do slot por +50% de Mana; seu texto também modela dano e Mana proporcionais. Fichas existentes: os primeiros feitiços (por data) ficaram em slot.
Humano (migração 0112): +1 em todos os testes (narrativo, o site não soma) e 1 slot de feitiço a mais (spell_slots(nível, raça)). Substitui o antigo +2 com vantagem; o doc ainda não traz.

## Slots de itens e carga (2026-12-15, migrações 0090 e 0091)
Itens arcanos (kind arcano, implantados contam): 1 no nível 1, 2 no 5, 3 no 13, 4 no 21 (arcane_slots); grant_item recusa passar do limite, mas o Mestre confirma e passa p_override. Equipar: 2 mãos (arma/escudo) e 1 armadura (set_equipped). Carga = Força de Massa x 5 kg (carryCapacity); peso em items.properties.weight_kg (sem peso = 0), aviso de sobrecarga na ficha, sem bloqueio. Tópicos em Regras: slots-de-feitico e slots-de-itens-e-carga. Pesos são proposta do Claude, editáveis pelo Mestre.

Nível 0 (os Arcanos) não tem limite de slots de feitiço nem de itens arcanos (migração 0092); A Justiça também modela alcance e dano (alcance maior tira dano 1 para 1; menor devolve metade, no máximo x1,5).

A Justiça (migração 0093): um único ajuste por conjuração; Mana x dano (metade ou dobro), alcance/área/duração x dano (maior tira 1 para 1; menor devolve metade, máx. x1,5) e dano dividido entre alvos. Mana x duração ficou de fora até o rework da Estrela.

A Estrela (migração 0098): transfere Mana ou Vida entre aliados a 10 m, 20 por turno, 25% se perde. Sem outros limites (decisão do Mestre; o teto de 20% da Vida do receptor saiu). Sem automação. A Justiça (texto final na 0103): Mana x dano ou duração na mesma proporção; alcance/área x dano inversa (+10% alcance = -10% dano; -10% alcance = +5% dano), sem tetos.

## Ferimentos por parte, corpo e rituais (2026-12-29, migrações 0113 a 0115)
- Cada feitiço tem símbolo (spells.sigil: 4 pontos, 6 retas; as diagonais indicam a família) e ritual de aprendizado (spells.ritual).
- Regra "Ferimentos e Sangramento" (rule_topics sistema-de-sangramento; domain/body.ts): cabeça 50%, tronco 100%, braço 30%,
  perna 40%, mão e pé 15% da Vida máxima. O Google Doc ainda não traz.
- characters.body guarda o dano por parte (part_damage); curar a Vida recupera as partes (trigger heal_parts); decepado não volta.
- Colheita Sombria: characters.corpse (corpse_set). Dano vai para o cadáver; a abóbora (cabeça) só sente mágico, que tira a Vida;
  tronco zerado desconecta.
- A ficha mostra um boneco (BodyFigure): vermelho = Vida, anel azul = Mana.
- Sangramento automático (2026-12-30, migração 0116): part_damage com corte já cria o sangramento na ficha ativa (sem confirmação). A tabela usa pontos, não
  faixas (pedido do Mestre; ele arredonda; o site usa o ponto mais próximo, migração 0117): membros 25/50/75/100% = graus 1–4, decepar (200%) = 6;
  cabeça e tronco 25/50/75/100/150/200% = graus 2, 3, 5, 6, 7, 8.
  O boneco é o traço do próprio Homem Vitruviano (public/img/vitruvio.webp, sem virilha, colorido por máscara): a cor das linhas é a Vida e o
  círculo é a Mana. O Mestre quer traço fino como o original, não redesenho. Dados da ficha em quadrinhos (Stat).
- Manifestações (spells.parent_id, migração 0120): Chamado faz parte de Lealdade: mesmo card e símbolo, um slot só; a ficha que tem
  Lealdade pode usar o Chamado.
- Colheita Sombria (Barbosa, migração 0119): a Vida está só na abóbora (registrar apenas dano mágico); do tronco para baixo o dano é desgaste do
  corpo (próprio ou cadáver), sem tirar Vida nem sangrar. Os cards de feitiço da ficha usam o mesmo SpellBody do Arcanismo.
- Todo dano numa parte sangra, por fora ou por dentro (decisão do Mestre; sem opção de corte). Golpe com o dobro da parte decepa/destrói.
- Subir de nível soma na hora o ganho de Vida e Mana máximas ao valor atual; descer tira (migração 0118, trigger level_bonus; não cura as partes).

## Caixas (2027-01-02, migração 0121)
Dinheiro em characters.money (caixa pessoal) e campaigns.money (caixa comunitário): ouro, prata, bronze e grama (bronze em gramas).
Só o Mestre altera (money_set; ✎ no card "Caixas" da Visão geral e na ficha). Unidade zerada não aparece; sem dinheiro o jogador
não vê nada. Sem compra no site (decisão do Mestre).

## Aba Comércio e Visão geral (2027-01-02, migração 0122)
campaign_cards.section: '' = Visão geral; 'comercio' = aba Comércio (/campanha/[id]/comercio). A Visão geral usa Masonry e mostra só o
caixa comunitário (o pessoal fica na ficha) e o inventário comunitário, além de estado, fichas, convite e membros. O que veio de
pelúcio fica com o dono do pelúcio, na mochila da ficha.

## Mochila única (2027-01-02, migração 0123)
A ficha tem um card só, "Mochila": caixa pessoal no topo, itens catalogados (peso automático) e itens soltos em characters.loose_items
(loose_item: add/set/remove; Mestre ou dono; só o Mestre define o peso). O card de inventário em texto saiu; inventory_text ficou sem
uso na tela (dados convertidos em itens soltos). backpack_kg não é mais usado.

Sem caixa comunitário (decisão do Mestre, 2027-01-02): o dinheiro é só o caixa pessoal, na ficha; a Visão geral mostra apenas o
inventário comunitário. campaigns.money ficou sem uso.
