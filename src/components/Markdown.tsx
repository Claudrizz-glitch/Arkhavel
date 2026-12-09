import type { ReactNode } from "react";

/** Renderizador mínimo e seguro (sem HTML cru): títulos, listas (- e 1.), **negrito**, *itálico*, citação com >, linha ---,
 * tabelas simples com |, imagem em linha própria ![legenda](/caminho ou https://). O negrito/itálico vale em todos eles. */
function inline(s: string): ReactNode[] {
  return s.split(/(\*\*(?:[^*]|\*[^*]+\*)+\*\*|\*[^*\s](?:[^*]*[^*\s])?\*)/g).map((p, i) => {
    if (p.length > 4 && p.startsWith("**") && p.endsWith("**")) return <strong key={i}>{inline(p.slice(2, -2))}</strong>;
    if (p.length > 2 && p.startsWith("*") && p.endsWith("*") && !p.startsWith("**")) return <em key={i}>{p.slice(1, -1)}</em>;
    return <span key={i}>{p}</span>;
  });
}
export function Markdown({ source }: { source: string }) {
  const lines = source.replace(/\r/g, "").split("\n");
  const out: ReactNode[] = [];
  let list: string[] = []; let ordered = false; let start = 1; let table: string[][] = []; let para: string[] = []; let quote: string[] = [];
  const flush = (k: number) => {
    if (para.length) { out.push(<p key={`p${k}`}>{inline(para.join(" "))}</p>); para = []; }
    if (quote.length) { out.push(<blockquote key={`q${k}`} className="mb-3 border-l-2 border-gold-600/60 pl-3 text-parch-300">{quote.map((x, i) => <p key={i}>{inline(x)}</p>)}</blockquote>); quote = []; }
    if (list.length) {
      const items = list.map((x, i) => <li key={i}>{inline(x)}</li>);
      out.push(ordered ? <ol key={`l${k}`} start={start} className="mb-3 list-decimal pl-5">{items}</ol> : <ul key={`l${k}`}>{items}</ul>); list = [];
    }
    if (table.length) {
      const [head, ...rows] = table;
      out.push(<div key={`t${k}`} className="mb-3 overflow-x-auto"><table className="w-full text-sm"><thead><tr>{head.map((h, i) => <th key={i} className="border-b border-gold-600/40 px-2 py-1 text-left text-gold-300">{inline(h)}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="border-b border-ink-700 px-2 py-1">{inline(c)}</td>)}</tr>)}</tbody></table></div>);
      table = [];
    }
  };
  lines.forEach((raw, k) => {
    const l = raw.trim();
    if (!l) return flush(k);
    const heading = /^(#{1,6}) (.*)$/.exec(l); const num = /^(\d+)\. (.*)$/.exec(l);
    if (heading) {
      flush(k);
      out.push(heading[1].length >= 3 ? <h3 key={k} className="mt-4 mb-1 text-lg">{inline(heading[2])}</h3> : <h2 key={k}>{inline(heading[2])}</h2>);
    }
    else if (/^-{3,}$/.test(l)) { flush(k); out.push(<hr key={k} className="my-4 border-ink-600" />); }
    else if (/^!\[[^\]]*\]\((\/[^\s)]+|https:\/\/[^\s)]+)\)$/.test(l)) {
      flush(k); const m = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(l)!;
      out.push(<figure key={k} className="my-3"><a href={m[2]} target="_blank" rel="noopener"><img src={m[2]} alt={m[1]} loading="lazy" className="mx-auto block max-h-[48rem] w-auto max-w-full rounded-md border border-gold-600/30" /></a>{m[1] && <figcaption className="mt-1 text-xs text-parch-500">{m[1]}</figcaption>}</figure>);
    }
    else if (l.startsWith(">")) { if (para.length || list.length || table.length) flush(k); const q = l.replace(/^>\s?/, ""); if (q) quote.push(q); }
    else if (/^[-*] /.test(l)) { if (para.length || table.length || quote.length || (list.length && ordered)) flush(k); ordered = false; list.push(l.slice(2)); }
    else if (num) { if (para.length || table.length || quote.length || (list.length && !ordered)) flush(k); if (!list.length) start = Number(num[1]); ordered = true; list.push(num[2]); }
    else if (l.startsWith("|")) { if (para.length || list.length || quote.length) flush(k); if (!/^\|[\s:|-]+\|?$/.test(l)) table.push(l.replace(/^\||\|$/g, "").split("|").map((c) => c.trim())); }
    else { if (list.length || table.length || quote.length) flush(k); para.push(l); }
  });
  flush(lines.length);
  return <div className="prose-rules">{out}</div>;
}
