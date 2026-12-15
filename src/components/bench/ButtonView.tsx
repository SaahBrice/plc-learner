import { GraphicsNotice } from '../GraphicsNotice';
import { useEffect, useRef, useState } from 'react';
import type { Wiring } from '../../../content/bench';
import { buttonModel } from './buttonModel';

export default function ButtonView({
  cut,
  numbered,
  down,
  wiring,
  door,
}: {
  wiring?: Wiring;
  door?: 'front' | 'back';
  cut: boolean;
  numbered: boolean;
  down: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const model = useRef<ReturnType<typeof buttonModel>>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    try {
      model.current = buttonModel(canvas.current!, cut, numbered, door);
    } catch (error) {
      console.warn(error);
      setFailed(true);
    }
    return () => model.current?.dispose();
  }, [door, cut, numbered]);
  useEffect(() => model.current?.press(down), [door, cut, numbered, down]);
  useEffect(() => model.current?.wire(wiring), [door, cut, numbered, wiring]);
  if (failed)
    return (
      <><GraphicsNotice /><svg viewBox="0 0 420 200" aria-label="Side section of push button">
        <rect x="51" y="12" width="36" height="176" rx="8" fill="#222" />
        <path d="M88 100 H150" stroke="#aaa" strokeWidth="70" />
        <rect x={down ? 32 : 12} y="35" width="50" height="130" rx="9" fill="#008552" />
        {[0, 1].map((i) => (
          <g key={i} transform={'translate(155 ' + (10 + 94 * i) + ')'}>
            <rect width="260" height="86" fill="#394047" rx="6" />
            <path d={'M190 19 H' + (i ? 63 : 127) + ' M190 68 H' + (i ? 63 : 127)} stroke="orange" strokeWidth="6" />
            <path d={'M0 43 H' + (down ? 121 : 69)} stroke="white" strokeWidth="9" />
            <rect x={down ? 115 : 63} y="12" width="12" height="64" fill="orange" />
            {numbered && (
              <text x="192" y="50" fill="white">
                {i ? '21–22' : '13–14'}
              </text>
            )}
          </g>
        ))}
      </svg></>
    );
  return (
    <div className="button-view">
      {door ? (
        <div className="block-key">{door === 'front' ? 'Door · operator side' : 'Door · inside'}</div>
      ) : (
        <div className="block-key">
          <span>Upper block{numbered ? ' · 13–14' : ''}</span>
          <span>Lower block{numbered ? ' · 21–22' : ''}</span>
        </div>
      )}
      <canvas ref={canvas} aria-label="Rotatable push button with two rear blocks" />
      <div>
        <span>Drag to rotate</span>
        <button onClick={() => model.current?.reset()}>Reset view</button>
      </div>
    </div>
  );
}
