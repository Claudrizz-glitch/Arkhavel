import type { ReactNode } from "react";

type Block = { key: string; node: ReactNode };

/** Cards curtos lado a lado, com a mesma altura na linha. */
function Row({ items }: { items: Block[] }) {
  const cols = items.length >= 3 ? "md:grid-cols-3" : items.length === 2 ? "md:grid-cols-2" : "";
  return <div className={`grid gap-4 ${cols}`}>{items.map((i) => <div key={i.key} className="min-w-0 [&>*]:h-full">{i.node}</div>)}</div>;
}

/** Arrumação da ficha. Os cards que crescem muito (Arcanismo, Bênçãos, itens) ocupam a largura toda: ao abrir
 *  "Mostrar tudo", só empurram o que vem abaixo, sem deixar um vazio na coluna ao lado. Os textos (descrição,
 *  inventário, anotações) também vão em largura total; lado a lado ficam só os cards curtos do topo. */
export function SheetGrid({ top, wide, bottom }: { top: Block[]; wide: Block[]; bottom: Block[] }) {
  return (
    <div className="space-y-4">
      <Row items={top} />
      {[...wide, ...bottom].map((i) => <div key={i.key} className="min-w-0">{i.node}</div>)}
    </div>
  );
}
