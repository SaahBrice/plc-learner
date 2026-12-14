// Draws an IEC-style electrical drawing from a DiagramDef and a simulation snapshot: numbered
// current paths, rails, wires at L+ potential in green, moving dashes where current flows,
// symbols for contacts, push buttons, coils, lamps, fuses, overloads and motors, device tags,
// terminal numbers, and the contact mirror under each coil.
import { cue } from '../../lib/audio/sound';
import type { ReactNode } from 'react';
import { elementConducts, elId, LOAD_KINDS, pt, segKey, sheetSegments, type DiagramDef, type ElDef, type SheetDef } from '../../../engine/schematic';
import type { SchSnap } from '../../../content/schematicSim';

const CW = 96;
const RH = 80;
const ML = 46;
const MT = 54;

const xOf = (c: number) => ML + c * CW + CW / 2;
const yOf = (r: number) => MT + r * RH;

export type Act = 'down' | 'up' | 'toggle' | 'trip';

export interface SchematicViewProps {
  def: DiagramDef;
  snap: SchSnap;
  /** device tags to highlight */
  hl?: string[];
  /** operator interaction on the drawing */
  onAct?: (tag: string, act: Act) => void;
  /** pick mode: click elements to select them */
  pick?: { selected: string[]; onPick: (id: string) => void; marks?: Record<string, 'ok' | 'bad' | 'missed'> };
  /** limit to these sheet ids */
  sheets?: string[];
  /**
   * meter mode, as a technician sees the panel: no live colouring, and a voltmeter whose black probe
   * sits on M. Click a terminal point to put the red probe there; probes are 'sheetId:c,r'.
   */
  meter?: { probes: string[]; onProbe: (key: string) => void };
}

/** the last few probe points are kept on the drawing */
export const MAX_PROBES = 4;
export const toggleProbe = (probes: string[], key: string) => (probes.includes(key) ? probes.filter((k) => k !== key) : [...probes, key].slice(-MAX_PROBES));

export function SchematicView(props: SchematicViewProps) {
  const sheets = props.def.sheets.filter((s) => !props.sheets || props.sheets.includes(s.id));
  return (
    <div className="sch">
      {props.snap.short && <div className="sch-short">⚡ {props.snap.short}</div>}
      <div className={`sch-sheets ${props.def.wrap ? 'wrap' : ''}`}>
        {sheets.map((s) => (
          <Sheet key={s.id} sheet={s} {...props} />
        ))}
      </div>
    </div>
  );
}

function Sheet({ sheet: s, def, snap, hl, onAct, pick, meter }: SchematicViewProps & { sheet: SheetDef }) {
  const res = snap.results[s.id];
  const realLive = res?.live ?? new Set<string>();
  // with the meter, nothing is coloured: the voltages must be measured
  const live = meter ? new Set<string>() : realLive;
  const flow = meter ? new Set<string>() : res?.flow ?? new Set<string>();
  const power = s.kind === 'power';
  const W = ML + s.cols * CW + (power ? 96 : 18);
  const H = MT + s.rows * RH + (power ? 34 : 86);
  const segs = sheetSegments(s);

  // connection dots where three or more conductors meet
  const degree = new Map<string, number>();
  const bump = (p: string) => degree.set(p, (degree.get(p) ?? 0) + 1);
  for (const [a, b] of segs) (bump(a), bump(b));
  for (const e of s.els) (bump(pt(e.at[0], e.at[1])), bump(pt(e.at[0], e.at[1] + (e.len ?? 1))));
  const xy = (p: string) => {
    const [c, r] = p.split(',').map(Number);
    return [xOf(c), yOf(r)] as const;
  };
  const devKind = (tag: string) => def.devices.find((d) => d.tag === tag)?.kind;

  return (
    <div className="sch-sheet">
      <div className="sch-title">
        {s.title}
        {snap.blown[s.id] && <span className="sch-blown"> · control fuse blown</span>}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} className={`sch-svg ${power ? 'power' : ''}`}>
        {/* numbered current paths */}
        {Array.from({ length: s.cols }, (_, c) => (
          <g key={c}>
            <rect x={ML + c * CW} y={6} width={CW} height={20} className="sch-pathbox" />
            <text x={xOf(c)} y={20} textAnchor="middle" className="sch-pathno">
              {c + 1}
            </text>
          </g>
        ))}
        {power ? (
          <text x={ML + 4} y={yOf(0) - 8} className="sch-rail">
            {s.top}
          </text>
        ) : (
          <text x={ML - 8} y={yOf(0) + 5} textAnchor="end" className="sch-rail">
            {s.top}
          </text>
        )}
        {!power && (
          <text x={ML - 8} y={yOf(s.rows) + 5} textAnchor="end" className="sch-rail">
            {s.bottom ?? 'M'}
          </text>
        )}
        {/* highlight boxes sit under everything */}
        {s.els.map((e, i) => {
          const id = elId(s, e, i);
          const mark = pick?.marks?.[id];
          const on = hl?.includes(e.tag) || pick?.selected.includes(id) || mark;
          if (!on) return null;
          const half = halfOf(e);
          const ym = (yOf(e.at[1]) + yOf(e.at[1] + (e.len ?? 1))) / 2;
          return <rect key={`h${id}`} x={xOf(e.at[0]) - 50} y={ym - half - 10} width={82} height={2 * half + 20} rx={8} className={`sch-hl ${mark ?? (pick?.selected.includes(id) ? 'sel' : '')}`} />;
        })}
        {/* wires */}
        {segs.map(([a, b]) => {
          const [x1, y1] = xy(a);
          const [x2, y2] = xy(b);
          const on = live.has(a) && live.has(b);
          return <line key={segKey(a, b)} x1={x1} y1={y1} x2={x2} y2={y2} className={on ? 'sch-w live' : 'sch-w'} />;
        })}
        {segs.map(([a, b]) => {
          const k = segKey(a, b);
          if (!flow.has(k)) return null;
          const [x1, y1] = xy(a);
          const [x2, y2] = xy(b);
          return <line key={`f${k}`} x1={x1} y1={y1} x2={x2} y2={y2} className="sch-flow" />;
        })}
        {/* elements */}
        {s.els.map((e, i) => {
          const id = elId(s, e, i);
          return (
            <Element
              key={id}
              e={e}
              id={id}
              snap={snap}
              live={live}
              flowing={flow.has(id)}
              powered={res?.powered.has(id) ?? false}
              hl={!!hl?.includes(e.tag)}
              devKind={devKind(e.tag)}
              delay={def.devices.find((d) => d.tag === e.tag)?.delayMs}
              onAct={onAct}
              pick={pick}
              power={power}
              motor={res?.motors[e.tag]}
              hideTag={(e.kind === 'plcIn' || e.kind === 'plcOut') && s.els.some((o, j) => j !== i && o.kind === e.kind && o.tag === e.tag && o.at[1] === e.at[1] && o.at[0] < e.at[0])}
            />
          );
        })}
        {[...degree].filter(([, n]) => n >= 3).map(([p]) => {
          const [x, y] = xy(p);
          return <circle key={`d${p}`} cx={x} cy={y} r={3.6} className={live.has(p) ? 'sch-dot live' : 'sch-dot'} />;
        })}
        {/* voltmeter: probe points and readings against M */}
        {meter && !power && (
          <g className="sch-meter">
            {[...degree.keys()].map((p) => {
              const [x, y] = xy(p);
              const key = `${s.id}:${p}`;
              const on = meter.probes.includes(key);
              return (
                <circle key={`p${p}`} cx={x} cy={y} r={on ? 6 : 5} className={on ? 'sch-probe on' : 'sch-probe'} onPointerDown={(ev) => (ev.preventDefault(), cue('probe'), meter.onProbe(key))}>
                  <title>Measure here (against M)</title>
                </circle>
              );
            })}
            {meter.probes
              .filter((k) => k.startsWith(`${s.id}:`))
              .map((k) => {
                const p = k.slice(s.id.length + 1);
                const [x, y] = xy(p);
                const v = realLive.has(p) ? '24 V' : '0 V';
                return (
                  <g key={`r${k}`} className="sch-reading" pointerEvents="none">
                    <rect x={x + 9} y={y - 24} width={46} height={20} rx={4} className={realLive.has(p) ? 'hi' : ''} />
                    <text x={x + 32} y={y - 9} textAnchor="middle">
                      {v}
                    </text>
                  </g>
                );
              })}
          </g>
        )}
        {/* contact mirror under each coil */}
        {!power &&
          s.els
            .filter((e) => e.kind === 'coil' || e.kind === 'timerCoil')
            .map((e, i) => <Mirror key={i} e={e} def={def} sheet={s} />)}
      </svg>
    </div>
  );
}

function Mirror({ e, def, sheet }: { e: ElDef; def: DiagramDef; sheet: SheetDef }) {
  const x = xOf(e.at[0]);
  const y = yOf(sheet.rows) + 16;
  const entries: { no: boolean; text: string }[] = [];
  for (const s of def.sheets)
    for (const el of s.els) {
      if (el.tag !== e.tag || LOAD_KINDS.has(el.kind)) continue;
      const no = el.kind === 'no' || el.kind === 'tno' || el.kind === 'main3' || el.kind === 'star3';
      const pins = el.pins ? el.pins.join('-') : el.kind === 'main3' || el.kind === 'star3' ? '1-6' : '';
      const where = s.id === sheet.id ? `${el.at[0] + 1}` : `${s.title.slice(0, 1)}${el.at[0] + 1}`;
      entries.push({ no, text: `${pins} ${where}` });
    }
  const nos = entries.filter((x) => x.no);
  const ncs = entries.filter((x) => !x.no);
  const rows = Math.max(nos.length, ncs.length, 1);
  return (
    <g className="sch-mirror">
      <line x1={x - 40} y1={y} x2={x + 40} y2={y} />
      <line x1={x} y1={y - 4} x2={x} y2={y + rows * 12 + 4} />
      {nos.map((n, k) => (
        <text key={`n${k}`} x={x - 4} y={y + 12 + k * 12} textAnchor="end">
          {n.text}
        </text>
      ))}
      {ncs.map((n, k) => (
        <text key={`c${k}`} x={x + 4} y={y + 12 + k * 12}>
          {n.text}
        </text>
      ))}
    </g>
  );
}

interface ElProps {
  e: ElDef;
  id: string;
  snap: SchSnap;
  live: Set<string>;
  flowing: boolean;
  powered: boolean;
  hl: boolean;
  devKind?: string;
  onAct?: (tag: string, act: Act) => void;
  pick?: SchematicViewProps['pick'];
  power: boolean;
  motor?: { state: string; dir: 1 | -1 };
  delay?: number;
  /** PLC terminals: the -A1 tag is printed once per row of terminals */
  hideTag?: boolean;
}

const halfOf = (e: ElDef) => (e.kind === 'link' ? 0 : e.kind === 'jumper' ? 14 : e.kind === 'motor3' ? 24 : e.kind === 'heater3' ? 22 : e.kind === 'plcIn' || e.kind === 'plcOut' ? 16 : e.kind === 'coil' || e.kind === 'timerCoil' || e.kind === 'lamp' ? 13 : 15);

const ACTUATED = new Set(['pbNo', 'pbNc', 'estop', 'selNo', 'selNc', 'lsNo', 'lsNc']);

function Element({ e, id, snap, live, flowing, powered, onAct, pick, power, motor, delay, hideTag }: ElProps) {
  const x = xOf(e.at[0]);
  const y0 = yOf(e.at[1]);
  const y1 = yOf(e.at[1] + (e.len ?? 1));
  const ym = (y0 + y1) / 2;
  const d = snap.dev[e.tag];
  const conducts = elementConducts(e, d);
  const topLive = live.has(pt(e.at[0], e.at[1]));
  const botLive = live.has(pt(e.at[0], e.at[1] + (e.len ?? 1)));
  const isLoad = LOAD_KINDS.has(e.kind);
  const half = halfOf(e);
  const noLeads = e.kind === 'jumper';
  const leadTop = noLeads ? null : <line x1={x} y1={y0} x2={x} y2={ym - half} className={topLive ? 'sch-w live' : 'sch-w'} />;
  const leadBot = (e.kind === 'motor3' && !e.six) || e.kind === 'heater3' || noLeads ? null : <line x1={x} y1={ym + half} x2={x} y2={y1} className={botLive ? 'sch-w live' : 'sch-w'} />;
  const flowLine = !flowing || noLeads ? null : LOAD_KINDS.has(e.kind) ? (
    <g>
      <line x1={x} y1={y0} x2={x} y2={ym - half} className="sch-flow" />
      {((e.kind !== 'motor3' && e.kind !== 'heater3') || e.six) && <line x1={x} y1={ym + half} x2={x} y2={y1} className="sch-flow" />}
    </g>
  ) : (
    <line x1={x} y1={y0} x2={x} y2={y1} className="sch-flow" />
  );

  let sym: ReactNode = null;
  const contact = (nc: boolean, closed: boolean, actuator?: ReactNode) => {
    // pivot at the bottom terminal; the blade leans left when open, rests right on the NC tab when closed
    const angle = closed ? (nc ? 22 : 0) : nc ? -28 : -28;
    const lineCls = closed && topLive ? 'sch-w live' : 'sch-w';
    return (
      <g>
        {nc && <line x1={x} y1={ym - 14} x2={x + 12} y2={ym - 14} className="sch-w" />}
        <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: `${x}px ${ym + 14}px`, transition: 'transform .14s' }}>
          <line x1={x} y1={ym + 14} x2={x} y2={ym - 16} className={lineCls} />
        </g>
        {actuator}
      </g>
    );
  };
  const pressed = !!d?.pressed;
  const link = (len = 24) => <line x1={x - 7} y1={ym} x2={x - len} y2={ym} className="sch-link" />;
  const off = pressed ? 4 : 0;

  switch (e.kind) {
    case 'no':
    case 'nc':
      sym = contact(e.kind === 'nc', conducts);
      break;
    case 'tno':
    case 'tnc':
      sym = contact(
        e.kind === 'tnc',
        conducts,
        <g>
          {link(30)}
          <path d={`M ${x - 22} ${ym - 7} A 7 7 0 0 0 ${x - 22} ${ym + 7}`} className="sch-sym" />
        </g>,
      );
      break;
    case 'pbNo':
    case 'pbNc':
      sym = contact(
        e.kind === 'pbNc',
        conducts,
        <g style={{ transform: `translateX(${off}px)`, transition: 'transform .1s' }}>
          {link(30)}
          <path d={`M ${x - 37} ${ym - 8} L ${x - 31} ${ym - 8} L ${x - 31} ${ym + 8} L ${x - 37} ${ym + 8}`} className={pressed ? 'sch-act on' : 'sch-act'} />
        </g>,
      );
      break;
    case 'estop':
      sym = contact(
        true,
        conducts,
        <g style={{ transform: `translateX(${off}px)`, transition: 'transform .1s' }}>
          {link(30)}
          <path d={`M ${x - 30} ${ym - 10} A 10 10 0 0 0 ${x - 30} ${ym + 10} Z`} className={pressed ? 'sch-estop on' : 'sch-estop'} />
        </g>,
      );
      break;
    case 'selNo':
    case 'selNc':
      sym = contact(
        e.kind === 'selNc',
        conducts,
        <g>
          {link(30)}
          <path d={`M ${x - 38} ${ym + 8} L ${x - 31} ${ym + 8} L ${x - 31} ${ym - 8} L ${x - 25} ${ym - 8}`} className={pressed ? 'sch-act on' : 'sch-act'} />
        </g>,
      );
      break;
    case 'lsNo':
    case 'lsNc':
      sym = contact(
        e.kind === 'lsNc',
        conducts,
        <g>
          {link(28)}
          <path d={`M ${x - 28} ${ym - 8} L ${x - 38} ${ym} L ${x - 28} ${ym + 8} Z`} className={pressed ? 'sch-act on' : 'sch-act'} />
        </g>,
      );
      break;
    case 'olNc':
    case 'olNo':
      sym = contact(
        e.kind === 'olNc',
        conducts,
        <g>
          {link(26)}
          <rect x={x - 42} y={ym - 8} width={16} height={16} className={d?.tripped ? 'sch-act bad' : 'sch-act'} />
          <path d={`M ${x - 40} ${ym + 3} L ${x - 37} ${ym + 3} L ${x - 37} ${ym - 3} L ${x - 31} ${ym - 3} L ${x - 31} ${ym + 3} L ${x - 28} ${ym + 3}`} className="sch-sym" />
        </g>,
      );
      break;
    case 'coil':
    case 'timerCoil':
      sym = (
        <g>
          <rect x={x - 17} y={ym - 13} width={34} height={26} className={powered ? 'sch-coil on' : 'sch-coil'} />
          {e.kind === 'timerCoil' && delay !== undefined && (
            <text x={x + 21} y={ym + 4} className={d?.timed ? 'sch-state' : 'sch-pin'}>
              {`${((d?.coil ? Math.min(d.since, delay) : 0) / 1000).toFixed(1)} / ${delay / 1000} s`}
            </text>
          )}
          {e.kind === 'timerCoil' && (
            <g>
              <rect x={x - 31} y={ym - 13} width={14} height={26} className={powered ? 'sch-coil on' : 'sch-coil'} />
              <path d={`M ${x - 31} ${ym - 13} L ${x - 17} ${ym + 13} M ${x - 17} ${ym - 13} L ${x - 31} ${ym + 13}`} className="sch-sym thin" />
            </g>
          )}
        </g>
      );
      break;
    case 'lamp':
      sym = (
        <g>
          <circle cx={x} cy={ym} r={13} className={powered ? 'sch-lamp on' : 'sch-lamp'} />
          <path d={`M ${x - 9} ${ym - 9} L ${x + 9} ${ym + 9} M ${x + 9} ${ym - 9} L ${x - 9} ${ym + 9}`} className="sch-sym" />
        </g>
      );
      break;
    case 'fuse':
    case 'fuse3':
      sym = (
        <g>
          <rect x={x - 6} y={ym - 15} width={12} height={30} className={d?.blown ? 'sch-coil bad' : 'sch-coil'} />
          <line x1={x} y1={ym - 15} x2={x} y2={ym + 15} className={topLive ? 'sch-w live' : 'sch-w'} />
        </g>
      );
      break;
    case 'mcb3':
      sym = contact(false, conducts, <path d={`M ${x - 4} ${ym - 18} L ${x + 4} ${ym - 10} M ${x + 4} ${ym - 18} L ${x - 4} ${ym - 10}`} className="sch-sym" />);
      break;
    case 'main3':
      sym = contact(false, conducts);
      break;
    case 'star3':
      sym = (
        <g>
          {contact(false, conducts)}
          <path d={`M ${x} ${y1} L ${x} ${y1 - 8} M ${x} ${y1 - 8} L ${x - 7} ${y1 - 14} M ${x} ${y1 - 8} L ${x + 7} ${y1 - 14}`} className="sch-sym" />
        </g>
      );
      break;
    case 'ol3':
      sym = (
        <g>
          <rect x={x - 12} y={ym - 15} width={24} height={30} className={d?.tripped ? 'sch-coil bad' : 'sch-coil'} />
          <path d={`M ${x} ${ym - 15} L ${x} ${ym - 6} L ${x - 6} ${ym - 6} L ${x - 6} ${ym + 6} L ${x} ${ym + 6} L ${x} ${ym + 15}`} className={topLive ? 'sch-w live' : 'sch-w'} />
        </g>
      );
      break;
    case 'plcIn':
    case 'plcOut': {
      // a terminal of the PLC: the status LED shows what the program sees (input) or commands (output)
      const on = e.kind === 'plcIn' ? powered : conducts;
      const name = e.ch ?? '';
      const split = name.indexOf('_');
      const lines = name.length > 7 && split > 0 ? [name.slice(0, split + 1), name.slice(split + 1)] : [name];
      sym = (
        <g>
          <rect x={x - 36} y={ym - 16} width={72} height={32} rx={3} className={on ? 'sch-plc on' : 'sch-plc'} />
          <circle cx={x - 26} cy={ym} r={4} className={on ? 'sch-led on' : 'sch-led'} />
          {lines.map((line, i) => (
            <text key={i} x={x + 6} y={ym + 4 + (lines.length > 1 ? i * 14 - 7 : 0)}
              textAnchor="middle" className="sch-ch" style={{ fontSize: Math.min(13, 54 / (0.62 * line.length)) }}>
              {line}
            </text>
          ))}
        </g>
      );
      break;
    }
    case 'jumper':
      sym = d?.pressed ? (
        <path d={`M ${x} ${y0 + 8} L ${x + 22} ${y0 + 8} L ${x + 22} ${y1 - 8} L ${x} ${y1 - 8}`} className="sch-jumper" />
      ) : null;
      break;
    case 'heater3': {
      const hot = motor?.state === 'run';
      sym = (
        <g>
          <rect x={x - 13} y={ym - 22} width={26} height={44} className={hot ? 'sch-heat on' : 'sch-coil'} />
          <path d={`M ${x} ${ym - 16} L ${x - 6} ${ym - 11} L ${x + 6} ${ym - 5} L ${x - 6} ${ym + 1} L ${x + 6} ${ym + 7} L ${x - 6} ${ym + 13} L ${x} ${ym + 16}`} className="sch-sym thin" />
          {hot && (
            <text x={x + 20} y={ym + 4} className="sch-state heat">
              heating
            </text>
          )}
        </g>
      );
      break;
    }
    case 'motor3': {
      const run = motor && motor.state !== 'stopped' && motor.state !== 'open';
      sym = (
        <g>
          <circle cx={x} cy={ym} r={24} className={run ? 'sch-coil on' : 'sch-coil'} />
          <text x={x} y={ym - 1} textAnchor="middle" className="sch-motor">
            M
          </text>
          <text x={x} y={ym + 14} textAnchor="middle" className="sch-pin">
            3~
          </text>
          {run && (
            <g className={motor!.dir > 0 ? 'sch-spin' : 'sch-spin rev'} style={{ transformOrigin: `${x}px ${ym}px` }}>
              <path d={`M ${x + 30} ${ym - 6} A 30 30 0 0 1 ${x + 18} ${ym + 24}`} className="sch-arrow" />
            </g>
          )}
          {motor && motor.state !== 'stopped' && (
            <text x={x + 30} y={ym + 34} className={motor.state === 'open' ? 'sch-state bad' : 'sch-state'}>
              {motor.state === 'run' ? (motor.dir > 0 ? 'running ⟳' : 'reverse ⟲') : motor.state === 'star' ? 'star Y' : motor.state === 'delta' ? 'delta Δ' : 'windings open'}
            </text>
          )}
        </g>
      );
      break;
    }
  }

  // three-phase marks on power leads
  const ticks = power ? (
    <path d={`M ${x - 6} ${y0 + 16} L ${x + 6} ${y0 + 10} M ${x - 6} ${y0 + 21} L ${x + 6} ${y0 + 15} M ${x - 6} ${y0 + 26} L ${x + 6} ${y0 + 20}`} className="sch-sym thin" />
  ) : null;

  const interactive = !!onAct && (ACTUATED.has(e.kind) || e.kind === 'olNc' || e.kind === 'olNo' || e.kind === 'ol3');
  const act = (a: 'down' | 'up') => {
    if (!onAct) return;
    if (e.kind === 'pbNo' || e.kind === 'pbNc') onAct(e.tag, a);
    else if (a === 'down') onAct(e.tag, e.kind === 'olNc' || e.kind === 'olNo' || e.kind === 'ol3' ? 'trip' : 'toggle');
  };
  const title = `-${e.tag}${e.pins ? ` ${e.pins.join('/')}` : ''}`;

  return (
    <g className={`sch-el ${interactive || pick ? 'click' : ''}`}>
      {leadTop}
      {leadBot}
      {sym}
      {ticks}
      {flowLine}
      {!hideTag && e.kind !== 'link' && e.kind !== 'jumper' && <text x={x - (e.kind === 'plcIn' || e.kind === 'plcOut' ? 40 : isLoad ? (e.kind === 'motor3' ? 30 : e.kind === 'heater3' ? 19 : e.kind === 'timerCoil' ? 36 : 22) : ACTUATED.has(e.kind) || e.kind.startsWith('ol') ? 46 : e.kind === 'ol3' ? 16 : 22)} y={ym - (isLoad || e.kind === 'plcOut' ? -4 : 4)} textAnchor="end" className="sch-tag">
        -{e.tag}
      </text>}
      {e.pins && (
        <>
          <text x={x + 7} y={y0 + 13} className="sch-pin">
            {e.pins[0]}
          </text>
          <text x={x + 7} y={y1 - 5} className="sch-pin">
            {e.pins[1]}
          </text>
        </>
      )}
      {(interactive || pick) && (
        <rect
          x={x - 46}
          y={ym - half - 8}
          width={70}
          height={2 * half + 16}
          className="sch-hit"
          onPointerDown={(ev) => {
            ev.preventDefault();
            if (pick) pick.onPick(id);
            else act('down');
          }}
          onPointerUp={() => !pick && act('up')}
          onPointerLeave={(ev) => !pick && ev.buttons && act('up')}
        >
          <title>{title}</title>
        </rect>
      )}
    </g>
  );
}
