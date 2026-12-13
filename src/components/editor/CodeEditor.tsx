import Editor, { type OnMount } from '@monaco-editor/react';
import { useEffect, useRef } from 'react';
import type { Diagnostic } from '../../../server/errorHints';
import { monaco } from '../../monaco';

interface Props {
  value: string;
  onChange?: (v: string) => void;
  onRun?: () => void;
  onSave?: () => void;
  diags?: Diagnostic[];
  height?: number | string;
  readOnly?: boolean;
}

export function CodeEditor({ value, onChange, onRun, onSave, diags = [], height, readOnly }: Props) {
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
  const runRef = useRef(onRun);
  const saveRef = useRef(onSave);
  runRef.current = onRun;
  saveRef.current = onSave;

  const lines = value.split('\n').length;
  const h = height ?? Math.min(Math.max(lines, 6) * 23 + 24, 560);

  const onMount: OnMount = (editor) => {
    editorRef.current = editor;
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runRef.current?.());
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => saveRef.current?.());
    applyMarkers();
  };

  const applyMarkers = () => {
    const model = editorRef.current?.getModel();
    if (!model) return;
    monaco.editor.setModelMarkers(
      model as any,
      'gcc',
      diags
        .filter((d) => d.line <= model.getLineCount())
        .map((d) => ({
          startLineNumber: d.line,
          startColumn: d.col,
          endLineNumber: d.line,
          endColumn: model.getLineMaxColumn(d.line),
          message: d.hint ? `${d.hint}\n\ngcc: ${d.message}` : d.message,
          severity: d.severity === 'error' ? monaco.MarkerSeverity.Error : monaco.MarkerSeverity.Warning,
        })),
    );
  };
  useEffect(applyMarkers, [diags]);

  return (
    <div className="editor-frame">
      <div className="editor-tabbar">
        <span className="dot r" /><span className="dot y" /><span className="dot g" />
        <span className="editor-file">main.c</span>
        {onRun && <span className="editor-kbd">Ctrl+Enter to run</span>}
      </div>
      <Editor
        height={h}
        language="c"
        theme="c-learner"
        value={value}
        onChange={(v) => onChange?.(v ?? '')}
        onMount={onMount}
        options={{
          readOnly,
          fontSize: 16,
          fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', ui-monospace, monospace",
          fontLigatures: true,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          tabSize: 4,
          automaticLayout: true,
          padding: { top: 10, bottom: 10 },
          renderLineHighlight: 'line',
          smoothScrolling: true,
          cursorBlinking: 'smooth',
          cursorSmoothCaretAnimation: 'on',
          bracketPairColorization: { enabled: true },
          scrollbar: { alwaysConsumeMouseWheel: false },
        }}
      />
    </div>
  );
}
