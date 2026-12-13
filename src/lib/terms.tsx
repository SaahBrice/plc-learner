// Glossary terms: bold green words with a hover/focus definition.
// Only the first occurrence of each term in a card (or animation note) is marked.
import { Fragment, type ReactNode } from 'react';
import { glossary } from '../../content/glossary';

interface Alias { key: string; exact: boolean; text: string }

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const aliases = new Map<string, Alias>();
for (const [key, e] of Object.entries(glossary)) {
  for (const m of e.match) {
    // all-caps acronyms (ADC, UART) only match in capitals, so "adc[0]" stays plain
    const exact = m === m.toUpperCase() && /[A-Z]/.test(m);
    aliases.set(m.toLowerCase(), { key, exact, text: m });
  }
}
const pattern = new RegExp(
  `(?<![\\w-])(${[...aliases.values()].map((a) => a.text).sort((a, b) => b.length - a.length).map(esc).join('|')})(?![\\w-])`,
  'gi',
);

export type Seg = string | { key: string; text: string };

/** Split plain text into strings and glossary hits, skipping terms already in `seen`. */
export function splitTerms(text: string, seen: Set<string>): Seg[] {
  const out: Seg[] = [];
  let last = 0;
  pattern.lastIndex = 0;
  for (let m: RegExpExecArray | null; (m = pattern.exec(text)); ) {
    const a = aliases.get(m[1].toLowerCase());
    if (!a || (a.exact && m[1] !== a.text) || seen.has(a.key)) continue;
    seen.add(a.key);
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push({ key: a.key, text: m[1] });
    last = m.index + m[1].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Term({ k, children }: { k: string; children: ReactNode }) {
  const def = glossary[k]?.def;
  if (!def) return <>{children}</>;
  return (
    <span className="term" tabIndex={0}>
      {children}
      <span className="term-pop" role="tooltip">{def}</span>
    </span>
  );
}

/** Render already-split segments. Split in the parent's render, never inside a child,
 *  so React's double render in StrictMode cannot see a half-filled `seen` set. */
/** Plain-text pieces may carry **bold**; a pair split by a glossary term just loses its stars. */
function bold(s: string) {
  const parts = s.split('**');
  if (parts.length === 1) return s;
  return parts.map((p, i) => (i % 2 ? <strong key={i}>{p}</strong> : <Fragment key={i}>{p}</Fragment>));
}

export function Segs({ segs }: { segs: Seg[] }) {
  return (
    <>
      {segs.map((s, i) => (typeof s === 'string' ? <Fragment key={i}>{bold(s)}</Fragment> : <Term key={i} k={s.key}>{s.text}</Term>))}
    </>
  );
}

/** Plain string (e.g. a quiz explanation) rendered with glossary terms. */
export function TermText({ text }: { text: string }) {
  return <Segs segs={splitTerms(text, new Set())} />;
}

// ---- remark plugin: turns glossary words in markdown text into links "#term-<key>" ----
type MdNode = { type: string; value?: string; url?: string; children?: MdNode[] };
const SKIP = new Set(['link', 'linkReference', 'inlineCode', 'code', 'heading', 'html', 'table']);

export function remarkTerms() {
  return (tree: MdNode) => {
    const seen = new Set<string>();
    const walk = (node: MdNode) => {
      if (!node.children || SKIP.has(node.type)) return;
      const next: MdNode[] = [];
      for (const child of node.children) {
        if (child.type === 'text' && child.value) {
          for (const s of splitTerms(child.value, seen)) {
            next.push(typeof s === 'string' ? { type: 'text', value: s } : { type: 'link', url: `#term-${s.key}`, children: [{ type: 'text', value: s.text }] });
          }
        } else {
          walk(child);
          next.push(child);
        }
      }
      node.children = next;
    };
    walk(tree);
  };
}
