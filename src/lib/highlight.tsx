// Tiny Structured Text highlighter for static code (quizzes, markdown, solutions).
import type { ReactNode } from 'react';
import { KEYWORDS } from '../../engine/st/lexer';
import { STDLIB } from '../../engine/stdlib';

const TYPES = new Set(['BOOL', 'INT', 'DINT', 'REAL', 'TIME', ...Object.keys(STDLIB)]);
const TOKEN = /(\(\*[\s\S]*?\*\)|\/\/.*$|\b(?:T|TIME)#-?[0-9_.a-z]+|%[IQM][XWD]?\d+(?:\.\d)?|\b(?:2|8|16)#[0-9a-f_]+|\b\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?\b|\b[A-Za-z_]\w*\b)/gim;

export function highlightLine(line: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let k = 0;
  for (const m of line.matchAll(TOKEN)) {
    const t = m[0];
    const i = m.index!;
    if (i > last) out.push(line.slice(last, i));
    const up = t.toUpperCase();
    let cls = '';
    if (t.startsWith('(*') || t.startsWith('//')) cls = 'tk-com';
    else if (t.startsWith('%')) cls = 'tk-pre';
    else if (/^(T|TIME)#/i.test(t) || /^\d/.test(t) || up === 'TRUE' || up === 'FALSE') cls = 'tk-num';
    else if (TYPES.has(up)) cls = 'tk-type';
    else if (KEYWORDS.has(up)) cls = 'tk-kw';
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
      {code.split('\n').map((l, i) => (
        <div key={i}>
          {highlightLine(l)}
          {'​'}
        </div>
      ))}
    </pre>
  );
}
