import { Markdown } from "./Markdown";

/** Descrição de item: textos longos com seções ("### ") usam Markdown; os demais seguem como parágrafo simples. */
export function ItemText({ text }: { text?: string | null }) {
  if (!text) return null;
  return /^### /m.test(text)
    ? <div className="mt-1 text-sm text-parch-300"><Markdown source={text} /></div>
    : <p className="mt-1 text-sm text-parch-300">{text}</p>;
}
