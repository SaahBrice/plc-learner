import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { LadderStatic } from '../components/ladder/LadderStatic';
import { CodeBlock } from './highlight';
import { remarkTerms, Term } from './terms';

export function Markdown({ children, terms = true }: { children: string; terms?: boolean }) {
  return (
    <div className="md">
      <ReactMarkdown
        remarkPlugins={terms ? [remarkGfm, remarkTerms] : [remarkGfm]}
        components={{
          pre: ({ children }) => <>{children}</>,
          a: ({ href, children }) =>
            href?.startsWith('#term-') ? <Term k={href.slice(6)}>{children}</Term> : <a href={href} target="_blank" rel="noreferrer">{children}</a>,
          code: ({ className, children }) => {
            const text = String(children);
            const block = className?.startsWith('language-') || text.includes('\n');
            if (!block) return <code className="inline">{children}</code>;
            const body = text.replace(/\n$/, '');
            if (className === 'language-ladder') return <LadderStatic text={body} />;
            return className === 'language-st' ? <CodeBlock code={body} /> : <pre className="outblock">{body}</pre>;
          },
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
