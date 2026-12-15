import { useEffect, useRef } from 'react';
import { cue } from '../../lib/audio/sound';

export function Press({ name = '', down, change }: { name?: string; down: boolean; change: (v: boolean) => void }) {
  const held = useRef(false);
  function set(value: boolean) {
    cue(value ? 'down' : 'up');
    change(value);
  }
  function release() {
    if (held.current) {
      held.current = false;
      set(false);
    }
  }
  useEffect(() => {
    window.addEventListener('blur', release);
    return () => window.removeEventListener('blur', release);
  });
  return (
    <>
      <button className="action" aria-pressed={down} onClick={() => set(!down)}>
        {down ? 'Release' : 'Press'} {name}
      </button>
      <button
        className="hold"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          held.current = true;
          set(true);
        }}
        onLostPointerCapture={release}
        onPointerCancel={release}
        onPointerUp={release}
        onBlur={release}
        onKeyDown={(e) => {
          if ([' ', 'Enter'].includes(e.key)) {
            e.preventDefault();
            if (!e.repeat) {
              held.current = true;
              set(true);
            }
          }
        }}
        onKeyUp={(e) => {
          if ([' ', 'Enter'].includes(e.key)) release();
        }}
      >
        Hold to press {name}
      </button>
    </>
  );
}
