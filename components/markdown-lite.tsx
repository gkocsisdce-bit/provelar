import Link from 'next/link';
import type { ReactNode } from 'react';

// Egyszerű, biztonságos Markdown-megjelenítő a cikkekhez: ## és ### címek, bekezdések, - és 1. listák,
// **félkövér**, *dőlt* és [hivatkozás](url). HTML-t nem enged át (React escape-el mindent).

function inline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${keyBase}-${i++}`;
    if (m[1]) out.push(<strong key={k} className="font-semibold text-foreground">{m[1]}</strong>);
    else if (m[2]) out.push(<em key={k}>{m[2]}</em>);
    else {
      const href = m[4];
      const internal = href.startsWith('/');
      out.push(
        internal
          ? <Link key={k} href={href} className="text-gold-text underline underline-offset-4">{m[3]}</Link>
          : <a key={k} href={href} target="_blank" rel="noopener noreferrer" className="text-gold-text underline underline-offset-4">{m[3]}</a>,
      );
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function MarkdownLite({ source }: { source: string }) {
  const blocks = source.replace(/\r/g, '').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className="space-y-5 text-[17px] leading-relaxed text-foreground/85">
      {blocks.map((b, bi) => {
        const k = `b${bi}`;
        if (b.startsWith('### ')) return <h3 key={k} className="pt-2 font-display text-xl font-semibold text-foreground">{inline(b.slice(4), k)}</h3>;
        if (b.startsWith('## ')) return <h2 key={k} className="pt-4 font-display text-2xl font-semibold text-foreground">{inline(b.slice(3), k)}</h2>;
        const lines = b.split('\n');
        if (lines.every((l) => /^- /.test(l)))
          return (
            <ul key={k} className="space-y-2 pl-1">
              {lines.map((l, li) => (
                <li key={li} className="flex gap-3"><span className="text-gold-text">—</span><span>{inline(l.slice(2), `${k}-${li}`)}</span></li>
              ))}
            </ul>
          );
        if (lines.every((l) => /^\d+\. /.test(l)))
          return (
            <ol key={k} className="list-decimal space-y-2 pl-6 marker:text-gold-text">
              {lines.map((l, li) => <li key={li}>{inline(l.replace(/^\d+\. /, ''), `${k}-${li}`)}</li>)}
            </ol>
          );
        return <p key={k}>{inline(lines.join(' '), k)}</p>;
      })}
    </div>
  );
}
