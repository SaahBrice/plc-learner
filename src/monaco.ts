// Bundle Monaco locally (no CDN) with only the C language.
import * as monaco from 'monaco-editor/esm/vs/editor/edcore.main';
import 'monaco-editor/esm/vs/basic-languages/cpp/cpp.contribution';
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import { loader } from '@monaco-editor/react';

(self as any).MonacoEnvironment = { getWorker: () => new EditorWorker() };

monaco.editor.defineTheme('c-learner', {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'keyword', foreground: 'c792ea' },
    { token: 'string', foreground: 'c3e88d' },
    { token: 'number', foreground: 'f78c6c' },
    { token: 'comment', foreground: '637777', fontStyle: 'italic' },
    { token: 'keyword.directive', foreground: '89ddff' },
    { token: 'type', foreground: 'ffcb6b' },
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
