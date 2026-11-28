import Link from "next/link";
import { pageTexts } from "@/lib/page-texts";
import { PageBlocks } from "@/components/PageBlocks";

export const revalidate = 60;

const CARDS = [
  { id: "racas", href: "/racas", t: "Raças e progressão", d: "Humano, Anão, Druída e Profano — tabelas de 21 níveis." },
  { id: "arcanismo", href: "/arcanismo", t: "Arcanismo", d: "Manipulação de mana, feitiços gerais, druídicos e contratos." },
  { id: "bencaos", href: "/bencaos", t: "As 22 Bênçãos", d: "Seis grupos, cada um com sua bênção extra." },
  { id: "itens", href: "/itens", t: "Equipamentos e itens", d: "Armas, armaduras, poções e itens arcanos." },
  { id: "regras", href: "/regras", t: "Regras do sistema", d: "Progressão, combate, sangramento, economia e mais." },
];
export default async function Home() {
  const text = await pageTexts("inicio");
  return (
    <>
      <section className="py-10 text-center">
        <h1 className="mt-2 text-5xl sm:text-6xl">{text("titulo", "Arkhavel", "título do início")}</h1>
        <div className="divider mx-auto max-w-md" />
        <p className="mx-auto max-w-2xl whitespace-pre-line text-parch-300">
          {text("apresentacao", "Antes da ascensão da humanidade, os Arcanos concederam aos homens o dom da magia e desapareceram misteriosamente, deixando suas bênçãos sob a guarda das Igrejas. Com o poder herdado dessa era, a Família Vetra fundou a Capital e unificou Arkhavel; só as Igrejas impedem a expansão dela. A cada 22 anos, no primeiro dia da primavera, ocorre o Grande Eclipse.", "apresentação")}
        </p>
        <div className="mt-6 flex justify-center">
          <Link className="btn btn-primary no-underline" href="/entrar">Entrar na campanha</Link>
        </div>
      </section>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CARDS.map((c) => (
          // O link cobre o card inteiro; os lápis do Mestre ficam por cima, fora do link.
          <div key={c.href} className="card relative transition hover:border-gold-400">
            <h2 className="text-xl">{text(`${c.id}_titulo`, c.t, `título do card ${c.t}`)}</h2>
            <p className="mt-1 text-sm text-parch-300">{text(`${c.id}_texto`, c.d, `texto do card ${c.t}`)}</p>
            <Link href={c.href} className="absolute inset-0 rounded-lg" aria-label={c.t} />
          </div>
        ))}
      </section>
      <PageBlocks page="inicio" />
    </>
  );
}
