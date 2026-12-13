import Editor, { type OnMount } from '@monaco-editor/react';
import { useEffect, useRef } from 'react';
import { monaco } from '../../monaco';

export interface Diag {
  line: number;
  col?: number;
  message: string;
  severity?: 'error' | 'warning';
}

interface Props {
  value: string;
  onChange?: (v: string) => void;
  onRun?: () => void;
  onSave?: () => void;
  diags?: Diag[];
  /** line being executed when stepping (highlighted) */
  activeLine?: number;
  height?: number | string;
  readOnly?: boolean;
  fileName?: string;
}

export function STEditor({ value, onChange, onRun, onSave, diags = [], activeLine, height, readOnly, fileName = 'main.st' }: Props) {
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
  const decoRef = useRef<any>(null);
  const runRef = useRef(onRun);
  const saveRef = useRef(onSave);
  runRef.current = onRun;
  saveRef.current = onSave;

  const lines = value.split('\n').length;
  const h = height ?? Math.min(Math.max(lines, 6) * 23 + 24, 560);

  const onMount: OnMount = (editor) => {
    editorRef.current = editor;
    decoRef.current = editor.createDecorationsCollection([]);
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runRef.current?.());
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => saveRef.current?.());
    applyMarkers();
    applyActive();
  };

  const applyMarkers = () => {
    const model = editorRef.current?.getModel();
    if (!model) return;
    monaco.editor.setModelMarkers(
      model as any,
      'plc',
      diags
        .filter((d) => d.line >= 1 && d.line <= model.getLineCount())
        .map((d) => ({
          startLineNumber: d.line,
          startColumn: d.col ?? 1,
          endLineNumber: d.line,
          endColumn: model.getLineMaxColumn(d.line),
          message: d.message,
          severity: d.severity === 'warning' ? monaco.MarkerSeverity.Warning : monaco.MarkerSeverity.Error,
        })),
    );
  };
  const applyActive = () => {
    decoRef.current?.set(
      activeLine ? [{ range: new monaco.Range(activeLine, 1, activeLine, 1), options: { isWholeLine: true, className: 'st-active-line' } }] : [],
    );
  };
  useEffect(applyMarkers, [diags]);
  useEffect(applyActive, [activeLine]);

  return (
    <div className="editor-frame">
      <div className="editor-tabbar">
        <span className="editor-file">{fileName}</span>
        {onRun && <span className="editor-kbd">Ctrl+Enter to run</span>}
      </div>
      <Editor
        height={h}
        language="iecst"
        theme="plc-dark"
        value={value}
        onChange={(v) => onChange?.(v ?? '')}
        onMount={onMount}
        options={{
          readOnly,
          fontSize: 17,
          fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', ui-monospace, monospace",
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          tabSize: 4,
          automaticLayout: true,
          padding: { top: 10, bottom: 10 },
          renderLineHighlight: 'line',
          scrollbar: { alwaysConsumeMouseWheel: false },
        }}
      />
    </div>
  );
}
