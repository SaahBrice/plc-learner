// Bundle Monaco locally (no CDN) with an IEC 61131-3 Structured Text language.
import * as monaco from 'monaco-editor/esm/vs/editor/edcore.main';
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import { loader } from '@monaco-editor/react';
import { KEYWORDS } from '../engine/st/lexer';
import { STDLIB } from '../engine/stdlib';

(self as any).MonacoEnvironment = { getWorker: () => new EditorWorker() };

const TYPES = ['BOOL', 'INT', 'DINT', 'REAL', 'TIME', ...Object.keys(STDLIB)];
const FUNCS = ['ABS', 'SQRT', 'LN', 'LOG', 'EXP', 'SIN', 'COS', 'TAN', 'EXPT', 'TRUNC', 'MOVE', 'MIN', 'MAX', 'LIMIT', 'SEL', 'SHL', 'SHR'];
const CONVS = ['INT_TO_REAL', 'REAL_TO_INT', 'DINT_TO_REAL', 'REAL_TO_DINT', 'INT_TO_DINT', 'DINT_TO_INT', 'TIME_TO_DINT', 'DINT_TO_TIME', 'BOOL_TO_INT', 'INT_TO_BOOL'];

monaco.languages.register({ id: 'iecst' });
monaco.languages.setLanguageConfiguration('iecst', {
  comments: { lineComment: '//', blockComment: ['(*', '*)'] },
  brackets: [['(', ')'], ['[', ']']],
  autoClosingPairs: [{ open: '(', close: ')' }, { open: '[', close: ']' }, { open: '(*', close: ' *)' }],
  indentationRules: {
    increaseIndentPattern: /^\s*(IF|ELSIF|ELSE|CASE|FOR|WHILE|REPEAT|VAR\w*|PROGRAM)\b.*$/i,
    decreaseIndentPattern: /^\s*(END_\w+|ELSIF|ELSE|UNTIL)\b.*$/i,
  },
});
monaco.languages.setMonarchTokensProvider('iecst', {
  ignoreCase: true,
  keywords: [...KEYWORDS].filter((k) => k !== 'TRUE' && k !== 'FALSE'),
  types: TYPES,
  funcs: [...FUNCS, ...CONVS],
  tokenizer: {
    root: [
      [/\(\*/, 'comment', '@comment'],
      [/\/\/.*$/, 'comment'],
      [/\b(T|TIME)#-?[0-9_.a-z]+/i, 'number.time'],
      [/%[IQM][XWD]?\d+(\.\d)?/i, 'address'],
      [/\b(2|8|16)#[0-9a-f_]+/i, 'number'],
      [/\b\d[\d_]*(\.\d[\d_]*)?([eE][+-]?\d+)?/, 'number'],
      [/\b(TRUE|FALSE)\b/i, 'constant'],
      [/[A-Za-z_]\w*/, { cases: { '@keywords': 'keyword', '@types': 'type', '@funcs': 'function', '@default': 'identifier' } }],
      [/:=|=>/, 'operator.assign'],
      [/[<>=+\-*/&]+/, 'operator'],
    ],
    comment: [
      [/\*\)/, 'comment', '@pop'],
      [/./, 'comment'],
    ],
  },
} as any);

monaco.languages.registerCompletionItemProvider('iecst', {
  provideCompletionItems(model: any, position: any) {
    const word = model.getWordUntilPosition(position);
    const range = { startLineNumber: position.lineNumber, endLineNumber: position.lineNumber, startColumn: word.startColumn, endColumn: word.endColumn };
    const K = monaco.languages.CompletionItemKind;
    const snip = monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet;
    const words = new Set<string>((model.getValue().match(/[A-Za-z_]\w*/g) ?? []) as string[]);
    const items: any[] = [
      { label: 'IF … END_IF', kind: K.Snippet, insertText: 'IF ${1:condition} THEN\n\t$0\nEND_IF;', insertTextRules: snip },
      { label: 'CASE … END_CASE', kind: K.Snippet, insertText: 'CASE ${1:step} OF\n\t0:\n\t\t$0\nEND_CASE;', insertTextRules: snip },
      { label: 'FOR … END_FOR', kind: K.Snippet, insertText: 'FOR ${1:i} := ${2:1} TO ${3:10} DO\n\t$0\nEND_FOR;', insertTextRules: snip },
      { label: 'VAR … END_VAR', kind: K.Snippet, insertText: 'VAR\n\t$0\nEND_VAR', insertTextRules: snip },
      ...[...KEYWORDS].map((k) => ({ label: k, kind: K.Keyword, insertText: k })),
      ...TYPES.map((t) => ({ label: t, kind: K.Class, insertText: t, detail: STDLIB[t]?.desc })),
      ...[...FUNCS, ...CONVS].map((f) => ({ label: f, kind: K.Function, insertText: `${f}($0)`, insertTextRules: snip })),
      ...[...words].filter((w) => !KEYWORDS.has(w.toUpperCase())).map((w) => ({ label: w, kind: K.Variable, insertText: w })),
    ];
    return { suggestions: items.map((i) => ({ ...i, range })) };
  },
} as any);

monaco.editor.defineTheme('plc-dark', {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'keyword', foreground: 'c792ea', fontStyle: 'bold' },
    { token: 'type', foreground: 'ffcb6b' },
    { token: 'function', foreground: '82aaff' },
    { token: 'number', foreground: 'f78c6c' },
    { token: 'number.time', foreground: 'f78c6c' },
    { token: 'constant', foreground: 'f78c6c' },
    { token: 'address', foreground: '89ddff' },
    { token: 'comment', foreground: '637777', fontStyle: 'italic' },
    { token: 'operator.assign', foreground: '89ddff' },
  ],
  colors: {
    'editor.background': '#0d1220',
    'editor.lineHighlightBackground': '#161e33',
    'editorLineNumber.foreground': '#3b4766',
    'editorLineNumber.activeForeground': '#8a9bc4',
    'editorGutter.background': '#0d1220',
    'editor.selectionBackground': '#2a3a66',
  },
});

loader.config({ monaco: monaco as any });
export { monaco };
