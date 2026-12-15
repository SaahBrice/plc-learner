import type { Device, Condition } from '../../../content/station';
import { Flow, Lamp } from './Circuit';
const ink = '#26394b',
  live = '#007759';
function Path({ d, on }: { d: string; on: boolean }) {
  return (
    <>
      <path d={d} stroke={on ? live : ink} strokeWidth="3" fill="none" />
      {on && <Flow d={d} />}
    </>
  );
}
export function Section({ device: d, s, lit }: { device: Device; s: Condition; lit: boolean }) {
  const magnet = d === 'relay' || d === 'contactor',
    stop = d === 'stop',
    power = d === 'rail';
  const active = stop ? s.stop : s.run;
  const many = d === 'contactor';
  return (
    <svg viewBox="0 0 530 314" role="img" aria-label="Working section" fontSize="17" fontWeight="bold" fill={ink}>
      <rect x="14" y="46" width="502" height="222" rx="14" fill="#243340" />
      {magnet ? (
        <>
          <text x="34" y="30">
            Coil
          </text>
          <text x="150" y="30">
            {many ? 'Carrier' : 'Armature'}
          </text>
          <text x="344" y="30">
            {many ? 'Three poles' : 'Moving bridge'}
          </text>
          <path d="M56 197 v-98 h68 v98" stroke="#90a5b1" strokeWidth="25" fill="none" />
          {Array.from({ length: 11 }, (_, i) => (
            <rect
              key={i}
              x="28"
              y={110 + i * 7}
              width="57"
              height="6.8"
              rx="3"
              fill={(many ? s.start : active) ? '#ffb342' : '#bb6938'}
              stroke="#824220"
            />
          ))}
          <g style={{ transform: active ? 'translateY(-32px)' : 'translateY(0)' }} className="part-slide">
            <rect x="32" y="230" width="450" height="16" fill="#d0dce1" rx="3" />
            {[...(many ? [223, 294, 365, 460] : [282])].map((x, i) => (
              <g key={x}>
                <rect x={x - 5} y="160" width="10" height="71" fill="#e1e2d5" />
                <rect x={x - 26} y="156" width="52" height="12" rx="2" fill={active ? '#38deb0' : '#da9753'} />
              </g>
            ))}
          </g>
          {(many ? [223, 294, 365, 460] : [282]).map((x, i) => (
            <g key={x}>
              <path
                d={`M${x - 19} 73 v46 M${x + 19} 73 v46`}
                stroke={active ? '#38deb0' : '#da9753'}
                strokeWidth={i === 3 ? 6 : 11}
              />
              <path d={`M${x - 19} 114 v10 M${x + 19} 114 v10`} stroke="#e8e8ec" strokeWidth="13" />
              <text x={x} y="68" textAnchor="middle" fill="#fff">
                {i === 3 ? 'Auxiliary' : many ? i + 1 : 'NO'}
              </text>
            </g>
          ))}
          {!many && (
            <g>
              <path
                style={{ transformOrigin: '400px 168px', transform: active ? 'scaleY(.5)' : 'none' }}
                className="part-slide"
                d="M400 230 v-10 l-14 -7 28 -10 -28 -10 28 -10 -28 -10 14 -6 v-8"
                stroke="#cdd4db"
                strokeWidth="4"
                fill="none"
              />
              <text x="353" y="146" fill="white">
                Return spring
              </text>
            </g>
          )}
          <path
            d={`M55 35 V125 M198 35 V${active ? 206 : 238} M398 35 L${many ? 365 : 282} ${active ? 130 : 162}`}
            stroke="#539ef3"
            strokeWidth="2"
            fill="none"
          />
          <text x="30" y="297">
            {active ? 'Pulled in · contacts closed' : 'At rest · gaps open'}
          </text>
        </>
      ) : power ? (
        <>
          <text x="24" y="29">
            Supply
          </text>
          <text x="275" y="29">
            Clamp
          </text>
          <text x="416" y="29">
            Wire
          </text>
          <rect x="40" y="87" width="153" height="119" rx="6" fill="#dee7ee" />
          <text x="55" y="119">
            AC input
          </text>
          <text x="55" y="153">
            ↓ conversion
          </text>
          <text x="55" y="186">
            DC 24 V
          </text>
          <path d="M193 142 H461" stroke="#d39047" strokeWidth="16" />
          <path d="M224 145 V73 H306 V145 M352 145 V73 H434 V145" stroke="#abb8c0" strokeWidth="7" fill="none" />
          {[265, 393].map((x) => (
            <g key={x} className="part-slide" style={{ transform: s.start ? 'translateY(19px)' : 'none' }}>
              <rect x={x - 13} y="63" width="26" height="48" fill="#cfd2d4" />
              <rect x={x - 31} y="106" width="62" height="10" fill="#a2afb8" />
            </g>
          ))}
          <path d="M319 33 L265 82 M442 33 L451 144" stroke="#53a5ff" fill="none" strokeWidth="2" />
          <text x="233" y="195" fill="white">
            One metal link
          </text>
          <text x="38" y="299">
            {s.start ? 'Clamps seated' : 'Clamps raised'} · cutaway of one block
          </text>
        </>
      ) : (
        <>
          <text x="45" y="30">
            {stop ? 'Mushroom head' : 'Selector cam'}
          </text>
          <text x="265" y="30">
            {stop ? 'Latch' : 'Plunger'}
          </text>
          <g
            className="part-slide"
            style={{
              transform: stop ? (s.stop ? 'translateX(38px)' : 'none') : s.stop ? 'rotate(90deg)' : 'none',
              transformOrigin: '115px 150px',
            }}
          >
            {stop ? (
              <>
                <rect x="34" y="78" width="60" height="150" rx="22" fill="#eb3b2f" />
                <rect x="94" y="126" width="122" height="48" fill="#b9c9d2" />
              </>
            ) : (
              <>
                <ellipse cx="115" cy="150" rx="47" ry="81" fill="#becbd3" />
                <circle cx="115" cy="150" r="15" fill="#495562" />
              </>
            )}
          </g>
          <g className="part-slide" style={{ transform: s.stop ? 'translateX(36px)' : 'none' }}>
            <rect x={stop ? 216 : 162} y="140" width={stop ? 55 : 109} height="20" fill="#f3e7d0" />
            <rect x="267" y="95" width="10" height="110" fill="#eba45c" />
          </g>
          <path
            d={stop ? 'M420 99 H262 v13 M420 201 H262 v-13' : 'M420 99 H318 v13 M420 201 H318 v-13'}
            fill="none"
            stroke={(stop ? !s.stop : s.stop) ? '#38deb0' : '#c97936'}
            strokeWidth="11"
          />
          {stop ? (
            <path d={s.stop ? 'M203 77 V130 h25 V77' : 'M203 58 V90 h25 V58'} fill="#f3cc34" />
          ) : (
            <circle cx="458" cy="150" r="36" stroke="#a9b5b9" strokeWidth="6" fill={lit ? '#ffcd42' : '#775124'} />
          )}
          <path
            d={`M97 34 V110 M287 34 L${stop ? 215 : 243} ${stop ? 88 : 148}`}
            stroke="#53a5ff"
            strokeWidth="2"
            fill="none"
          />
          <text x="24" y="296">
            {stop
              ? s.stop
                ? 'Caught · gap open'
                : 'Released · path closed'
              : s.stop
                ? 'Cam pushes · lamp lit'
                : 'Cam clear · lamp dark'}
          </text>
        </>
      )}
    </svg>
  );
}

function Switch({
  x,
  y,
  on,
  nc = false,
  label,
  flow,
}: {
  x: number;
  y: number;
  on: boolean;
  nc?: boolean;
  label: string;
  flow: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        d={nc ? 'M0 -31 V-14 H14 M0 31 V14 L13 -17' : 'M0 -31 V-14 M0 31 V14 L-13 -17'}
        fill="none"
        stroke={on ? live : ink}
        strokeWidth="3"
      />
      {flow && <Flow d="M0 -31 V31" />}
      <text x="19" y="5" fontSize="18">
        {label}
      </text>
    </g>
  );
}
export function Drawing({
  device: d,
  s,
  choice: c,
  lit,
}: {
  device: Device;
  s: Condition;
  choice: number;
  lit: boolean;
}) {
  const panel = d === 'panel',
    rail = d === 'rail',
    main = d === 'contactor',
    stop = d === 'stop';
  const holding = !panel && !rail && !main;
  const bypass = c === 1,
    auto = stop && c === 0,
    ignore = stop && c === 2;
  const coil = main ? s.start : s.run;
  const split = panel && c === 2;
  const top = panel ? s.stop : rail || main ? s.start : !s.stop;
  return (
    <svg viewBox="0 0 530 348" fontSize={18} fontWeight="bold" fill={ink} aria-label="24 volt circuit">
      <path d="M36 40 H493 M36 312 H493" stroke={ink} fill="none" strokeWidth="3" />
      <text x="15" y="25">
        +24 V
      </text>
      <text x="15" y="338">
        0 V
      </text>
      {s.power && coil && <Flow d="M36 40 H105 M105 312 H36" />}
      <Path d="M105 40 V69" on={coil && top} />
      <Switch
        x={105}
        y={100}
        on={top}
        flow={coil && top}
        nc={holding}
        label={panel ? 'S3' : holding ? (stop ? 'S0' : 'S2') : 'S1'}
      />
      {split && (
        <>
          <Path d="M105 40 H235 V69 M235 131 V148 H105" on={s.start} />
          <Switch x={235} y={100} on={s.start} flow={s.start} label="S1" />
        </>
      )}
      {holding && ((c === 0 && !stop) || ignore) && <Path d="M105 40 H218 V148 H105" on={coil && s.stop} />}
      {holding && c === 0 && !stop && <rect x="195" y="68" width="50" height="68" fill="#f6f8fa" />}
      {holding && c === 0 && !stop && <Switch x={218} y={100} on={s.run} flow={s.run} label="K1" />}
      <Path d="M105 131 V148" on={coil && top} />
      {(holding && !auto) || (panel && c === 1) ? (
        <>
          <Path d="M105 148 V159 M105 221 V235" on={coil && s.start} />
          <Path d="M105 235 V246" on={coil} />
          <Switch x={105} y={190} on={s.start && (!stop || s.run)} flow={s.start && coil} label="S1" />
          {holding && (bypass || ignore) && (
            <>
              <Path d="M105 148 H226 V159 M226 221 V235 H105" on={coil} />
              <Switch x={226} y={190} on={s.run} flow={coil} label="K1 · 13–14" />
            </>
          )}
        </>
      ) : (
        <Path d="M105 148 V246" on={coil} />
      )}
      {rail && (
        <>
          <circle cx="105" cy="181" r="7" fill="white" stroke={ink} strokeWidth="2" />
          <text x="121" y="171">
            1 · wire 101
          </text>
        </>
      )}
      {main || holding ? (
        <>
          <rect x="81" y="246" width="48" height="37" fill={coil ? '#a6f2d6' : 'white'} stroke={ink} strokeWidth="3" />
          <text x="64" y="266" textAnchor="end">
            {main ? 'K2' : 'K1'}
          </text>
          <text x="137" y="261">
            A1
          </text>
          <text x="137" y="288">
            A2
          </text>
        </>
      ) : (
        <Lamp x={105} y={266} on={lit} />
      )}
      {rail && c !== 2 ? (
        <>
          <path d="M105 286 V296 H235" stroke={ink} strokeWidth="3" fill="none" />
          <text x="241" y="289">
            {c === 0 ? '3 · spare' : '1 · feed'}
          </text>
          {c === 1 && <path d="M235 296 H355 V181 H105" fill="none" stroke={ink} strokeWidth="3" />}
        </>
      ) : (
        <Path d={main || holding ? 'M105 283 V312' : 'M105 286 V312'} on={coil} />
      )}
      {rail && c === 2 && (
        <text x="131" y="305">
          2 · wire 102
        </text>
      )}
      {panel && (
        <>
          <text x="62" y="271">
            H1
          </text>
          <text x="130" y="252">
            X1
          </text>
          <text x="130" y="294">
            X2
          </text>
        </>
      )}
      {(holding || main) && (
        <>
          <Path
            d={
              holding
                ? 'M105 239 H396 V246'
                : main && c === 0
                  ? 'M105 146 H396 V246'
                  : main && c === 2
                    ? 'M396 40 V246'
                    : 'M370 40 V117 M370 179 V225 H396 V246'
            }
            on={lit}
          />
          {main && c === 1 && <Switch x={370} y={148} on={s.run} flow={lit} label="K2 · 13–14" />}
          <Lamp x={396} y={266} on={lit} />
          <Path d="M396 286 V312" on={lit} />
          {lit && (
            <Flow
              d={
                holding || (main && c === 0)
                  ? 'M396 312 H105'
                  : c === 1
                    ? 'M105 40 H370 M396 312 H105'
                    : 'M105 40 H396 M396 312 H105'
              }
            />
          )}
        </>
      )}
    </svg>
  );
}
