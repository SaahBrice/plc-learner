import { closed, conducts, mate, type Pin, type Wiring } from '../../../content/bench';

const ink = '#26394b',
  green = '#007454';
export function Flow({ d }: { d: string }) {
  return <path className="bench-flow" d={d} fill="none" stroke="#1ecf95" strokeWidth="4" strokeDasharray="5 13" />;
}
// IEC make and break contacts, drawn in their unoperated position. Rotate the
// complete symbol, including the stop of the break contact, for horizontal runs.
export function Contact({
  x,
  y,
  a,
  b,
  on,
  vertical = false,
  label = '',
  flow = false,
  nc = Number(a) > 20,
}: {
  x: number;
  y: number;
  a: number | string;
  b: number | string;
  on: boolean;
  vertical?: boolean;
  label?: string;
  flow?: boolean;
  nc?: boolean;
}) {
  const valid = typeof a !== 'number' || typeof b !== 'number' || mate(a as Pin, b as Pin) || mate(b as Pin, a as Pin);
  return (
    <g transform={`translate(${x} ${y})`} fontSize="16" textAnchor="middle" fill={ink}>
      <g
        transform={vertical ? '' : 'rotate(-90)'}
        stroke={on ? green : ink}
        strokeWidth="3"
        strokeLinejoin="round"
        fill="none"
      >
        <path d="M0 -62 V-18 M0 18 V62" />
        {valid && <path d={nc ? 'M0 -18 H19 M0 18 L17 -22' : 'M0 18 L-17 -21'} />}
        {flow && <Flow d="M0 -62 V62" />}
      </g>
      <text x={vertical ? 32 : -37} y={vertical ? -24 : -10}>
        {a}
      </text>
      <text x={vertical ? 32 : 37} y={vertical ? 38 : -10}>
        {b}
      </text>
      <text fill={on ? green : ink} x={vertical ? 58 : 0} y={vertical ? 6 : 34}>
        {label} {valid ? (on ? 'closed' : 'open') : 'unpaired'}
      </text>
    </g>
  );
}
export function Symbols({ down }: { down: boolean }) {
  return (
    <svg viewBox="0 0 400 225" aria-label="Fixed make and break symbols in both orientations">
      {[0, 1].map((i) => (
        <g key={i}>
          {[false, true].map((v) => (
            <Contact
              key={String(v)}
              x={i * 200 + (v ? 70 : 100)}
              y={v ? 153 : 42}
              vertical={v}
              a={i ? 21 : 13}
              b={i ? 22 : 14}
              on={i ? !down : down}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}
export function Lamp({ x, y, on }: { x: number; y: number; on: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={ink} strokeWidth={2.6}>
      <circle r="20" fill={on ? '#ffd24a' : 'white'} />
      <path d="M-14 -14 L14 14 M-14 14 L14 -14" />
      {on && <path stroke="#b57b00" d="M-28 0 h-9 M28 0 h9 M-20 -20 l-6 -6 M20 -20 l6 -6 M-20 20 l-6 6 M20 20 l6 6" />}
    </g>
  );
}
export function Circuit({ w, first, second, two }: { w: Wiring; first: boolean; second: boolean; two: boolean }) {
  const split = two && w.link === 'parallel',
    ok = closed(w, first, second, two);
  const x = conducts(w.a, w.b, first),
    y = conducts(w.second, w.second === 13 ? 14 : 22, second);
  const trunk = 'M35 116 V67 H63 M357 67 H385 V133 M385 173 V247 H35 V176';
  const routes = split
    ? ['M63 67 H148', 'M272 67 H357', 'M63 67 H90 V177 H148', 'M272 177 H334 V67 H357']
    : two
      ? ['M63 67 H68', 'M192 67 H228', 'M352 67 H357']
      : ['M63 67 H148', 'M272 67 H357'];
  return (
    <svg viewBox="0 0 430 270" role="img" aria-label="24 volt supply, contacts and call lamp">
      <path stroke={ink} strokeWidth="3" fill="none" d={trunk + ' ' + routes.join(' ')} />
      {ok && (
        <Flow
          d={
            trunk + ' ' + (split ? [...(x ? routes.slice(0, 2) : []), ...(y ? routes.slice(2) : [])] : routes).join(' ')
          }
        />
      )}
      {split && [90, 334].map((n) => <circle key={n} cx={n} cy={67} r={5} fill={ink} />)}
      <Contact x={two && !split ? 130 : 210} y={67} a={w.a} b={w.b} on={x} flow={ok && x} label={two ? 'S1' : ''} />
      {two && (
        <Contact
          x={split ? 210 : 290}
          y={split ? 177 : 67}
          a={w.second}
          b={w.second === 13 ? 14 : 22}
          on={y}
          flow={ok && y}
          label="S2"
        />
      )}
      <g textAnchor="middle" fontSize="17" fontWeight="bold" fill={ink}>
        <rect x="4" y="116" width="62" height="60" rx="6" fill="#33485a" />
        <text x="35" y="132" fill="white">
          +
        </text>
        <text x="35" y="152" fill="white">
          24 V
        </text>
        <text x="35" y="171" fill="white">
          −
        </text>
        <Lamp x={385} y={153} on={ok} />
        <text x="355" y="215">
          {ok ? 'Lit' : 'Off'}
        </text>
      </g>
    </svg>
  );
}
