// Registers drawn bit by bit, most significant bit on the left: the binary pattern, its value as the
// data type reads it (two's complement for signed types) and in hex. Optional captions under each bit
// tie the bits of an I/O byte to their terminals.
import type { AnimSpec, RegDef } from '../../../content/types';

type Reg = Extract<AnimSpec, { kind: 'register' }>;

const W = 860;
const NAME_W = 118;
const VAL_W = 170;

export function regValue(def: RegDef, v: number) {
  const n = def.bits;
  const mod = 2 ** n;
  const u = ((Math.trunc(v) % mod) + mod) % mod;
  const signed = def.signed && u >= mod / 2 ? u - mod : u;
  return { u, shown: def.signed ? signed : u, hex: u.toString(16).toUpperCase().padStart(n / 4, '0') };
}

export function RegisterView({ anim, i }: { anim: Reg; i: number }) {
  const st = anim.steps[i];
  const prev = i > 0 ? anim.steps[i - 1] : undefined;
  let y = 8;
  const rows = anim.regs.map((def) => {
    const box = Math.min(60, (W - NAME_W - VAL_W) / Math.min(16, def.bits));
    const top = y;
    const capH = def.labels ? 48 : 0;
    const pitch = 88 + capH;
    y += pitch * Math.ceil(def.bits / 16);
    const { u, shown, hex } = regValue(def, st.values[def.name] ?? 0);
    const before = prev ? regValue(def, prev.values[def.name] ?? 0).u : u;
    const hl = new Set(st.hl?.[def.name] ?? []);
    const bits = Array.from({ length: def.bits }, (_, k) => def.bits - 1 - k); // MSB first
    return (
      <g key={def.name} transform={`translate(0 ${top})`}>
        <text x={0} y={44} className="rg-name">
          {def.name}
        </text>
        <text x={0} y={62} className="rg-type">
          {def.bits} bit{def.signed ? ', signed' : ''}
        </text>
        {bits.map((b, k) => {
          const x = NAME_W + (k % 16) * box;
          const on = (u >>> b) & 1;
          const changed = ((before >>> b) & 1) !== ((u >>> b) & 1);
          const sign = def.signed && b === def.bits - 1;
          return (
            <g key={b} transform={`translate(0 ${Math.floor(k / 16) * pitch})`}>
                <text x={x + box / 2} y={16} textAnchor="middle" className="rg-idx">
                  {b}
                </text>
              <rect
                x={x + 1.5}
                y={22}
                width={box - 3}
                height={36}
                rx={4}
                className={`rg-bit ${on ? 'on' : ''} ${sign ? 'sign' : ''} ${hl.has(b) ? 'hl' : ''} ${changed ? 'changed' : ''}`}
              />
              <text x={x + box / 2} y={48} textAnchor="middle" className={`rg-bit-t ${on ? 'on' : ''}`} style={{ fontSize: 21 }}>
                {on ? 1 : 0}
              </text>
              {b % 4 === 0 && b > 0 && <line x1={x + box} y1={20} x2={x + box} y2={60} className="rg-nib" />}
              {def.labels?.[b] &&
                def.labels[b].split('\n').map((line, j) => (
                  <text key={j} x={x + box / 2} y={78 + j * 16} textAnchor="middle" className={`rg-cap ${hl.has(b) ? 'hl' : ''}`} textLength={line.length * 6.6 > box + 2 ? box + 2 : undefined} lengthAdjust="spacingAndGlyphs">
                    {line}
                  </text>
                ))}
            </g>
          );
        })}
        {def.signed && (
          <text x={NAME_W + box / 2} y={76 + capH} textAnchor="middle" className="rg-sign-t">
            sign
          </text>
        )}
        <text x={W - 4} y={40} textAnchor="end" className={`rg-dec ${def.signed && shown < 0 ? 'neg' : ''}`}>
          {shown.toLocaleString('en-US')}
        </text>
        <text x={W - 4} y={60} textAnchor="end" className="rg-hex">
          16#{hex}
        </text>
      </g>
    );
  });
  return (
    <svg viewBox={`0 0 ${W} ${y}`} className="rg-svg">
      {rows}
    </svg>
  );
}
