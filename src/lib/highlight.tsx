// Tiny C syntax highlighter for static code (stepper, quizzes, markdown).
import type { ReactNode } from 'react';

const KW = new Set('auto break case char const continue default do double else enum extern float for goto if inline int long register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while bool true false NULL uint8_t uint16_t uint32_t int8_t int16_t int32_t size_t'.split(' '));
const TYPES = new Set('char double float int long short signed unsigned void bool uint8_t uint16_t uint32_t int8_t int16_t int32_t size_t FILE'.split(' '));
const TOKEN = /(\/\/.*$|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|^\s*#\s*\w+(?:\s*<[^>]*>)?|\b\d+(?:\.\d+)?[fFuUlL]?\b|0x[0-9a-fA-F]+|\b[A-Za-z_]\w*\b)/gm;

export function highlightLine(line: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0, k = 0;
  for (const m of line.matchAll(TOKEN)) {
    const t = m[0], i = m.index!;
    if (i > last) out.push(line.slice(last, i));
    let cls = '';
    if (t.startsWith('//') || t.startsWith('/*')) cls = 'tk-com';
    else if (t.startsWith('"') || t.startsWith("'")) cls = 'tk-str';
    else if (/^\s*#/.test(t)) cls = 'tk-pre';
    else if (/^(\d|0x)/.test(t)) cls = 'tk-num';
    else if (TYPES.has(t)) cls = 'tk-type';
    else if (KW.has(t)) cls = 'tk-kw';
    else if (line.slice(i + t.length).trimStart().startsWith('(')) cls = 'tk-fn';
    out.push(cls ? <span key={k++} className={cls}>{t}</span> : t);
    last = i + t.length;
  }
  if (last < line.length) out.push(line.slice(last));
  return out;
}

export function CodeBlock({ code, className = '' }: { code: string; className?: string }) {
  return (
    <pre className={`codeblock ${className}`}>
      {code.split('\n').map((l, i) => <div key={i}>{highlightLine(l)}{'\u200b'}</div>)}
    </pre>
  );
}
