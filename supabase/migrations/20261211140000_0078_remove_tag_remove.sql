-- O gerenciador mexe só na barra de filtros (decisão do Mestre): a função que apagava a tag dos cards saiu.
drop function if exists public.tag_remove(text, text);
