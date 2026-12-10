import { Markdown } from "./Markdown";

/** Descrição de item: textos longos com seções ("### ") usam Markdown; os demais seguem como parágrafo simples. */
export function ItemText({ text }: { text?: string | null }) {
  if (!text) return null;
  return /^(### |\|)|\*\*/m.test(text)
    // Os tópicos do item são só negrito no corpo do texto, para não competirem com o título do card.
    ? <div className="mt-1 text-sm text-parch-300 [&_h3]:!mb-1 [&_h3]:!mt-3 [&_h3]:!font-sans [&_h3]:!text-sm [&_h3]:!font-bold [&_h3]:!tracking-normal [&_h3]:!text-parch-100"><Markdown source={text} /></div>
    : <p className="mt-1 text-sm text-parch-300">{text}</p>;
}
