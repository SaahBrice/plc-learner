import { diagnostic } from '../../../content/stage1/mission';
import { lazy, Suspense, useState, useEffect, useRef } from 'react';
import { cue, machineVoice, useAudible } from '../../lib/audio/sound';
import { Markdown } from '../../lib/Markdown';
import type { FieldCard, Model } from '../../../content/stage1/field';
import './field.css';
const Equipment = lazy(() => import('./Equipment'));
const green = '#00795e',
  ink = '#21384a',
  hot = '#be4528';
function Wire({ d, on = false }: { d: string; on?: boolean }) {
  return (
    <>
      <path d={d} fill="none" stroke={on ? green : ink} strokeWidth="4" />
      {on && <path d={d} fill="none" stroke="#9af7cd" strokeWidth="3" strokeDasharray="9 9" className="bench-flow" />}
    </>
  );
}
function Protection({ v, mode }: { v: number; mode: number }) {
  const open = v === 2,
    trip = v === 1,
    run = !open && !trip;
  return (
    <>
      <text x="34" y="34">
        {mode === 1 ? 'Breaker' : 'Q1 · breaker'}
      </text>
      <text x="273" y="34">
        {mode === 1 ? 'Thermal strip' : 'F2 · overload'}
      </text>
      <Wire d="M92 54V94 M92 158V208H286V168" on={run} />
      <path
        d="M92 158V94"
        stroke={run ? green : ink}
        strokeWidth="7"
        className="part-slide"
        style={{ transformOrigin: '92px 158px', transform: open ? 'rotate(-38deg)' : '' }}
      />
      <path d="M67 70l12 12m0 -12L67 82M115 112h25v32h-25" stroke={ink} fill="none" strokeWidth="3" />
      <path
        d="M286 170V78"
        stroke={trip ? hot : '#ab7549'}
        strokeWidth="18"
        className="part-slide"
        style={{ transformOrigin: '286px 170px', transform: trip ? 'rotate(21deg)' : '' }}
      />
      <path
        d="M286 170V78"
        stroke="#d7d9de"
        strokeWidth="7"
        className="part-slide"
        style={{ transformOrigin: '286px 170px', transform: trip ? 'rotate(21deg)' : '' }}
      />
      <path
        d={mode === 1 ? 'M315 88H435V182' : 'M315 88H435V257H173V318'}
        fill="none"
        stroke={ink}
        strokeDasharray="6 5"
        strokeWidth="3"
      />
      <text x="352" y="73">
        Trip latch
      </text>
      <text x="25" y="244">
        {open ? 'Open' : 'Closed'}
      </text>
      <text x="245" y="244" fill={trip ? hot : ink}>
        {trip ? 'Hot · tripped' : 'Cool'}
      </text>
      {mode > 1 && (
        <>
          <Wire d="M28 326H132 M201 326H285 M370 326H502" on={!trip} />
          <path d="M132 326L212 310M201 326V301" fill="none" stroke={ink} strokeWidth="4" />
          <Wire d="M132 326L201 312V326" on={!trip} />
          <rect
            x="285"
            y="304"
            width="85"
            height="44"
            stroke={ink}
            fill={!trip ? '#b8f1d8' : 'white'}
            strokeWidth="3"
          />
          <text x="309" y="333">
            K2
          </text>
          <text x="19" y="302">
            24 V
          </text>
          <text x="471" y="303">
            0 V
          </text>
          <text x="113" y="293">
            95
          </text>
          <text x="193" y="293">
            96
          </text>
        </>
      )}
      <text x="25" y="392">
        {mode === 1
          ? 'One pole shown'
          : trip
            ? '95–96 open · coil off'
            : open
              ? 'Coil on · main feed lost'
              : 'Coil on · main feed present'}
      </text>
    </>
  );
}
function Drive({ v, mode, valve }: { v: number; mode: number; valve: boolean }) {
  const on = v === 1;
  if (valve)
    return (
      <>
        <text x="22" y="46">
          Spring
        </text>
        <text x="22" y="138">
          Coil
        </text>
        <path d="M108 42H258L240 55L280 68L240 81L276 94L260 110" stroke={ink} strokeWidth="4" fill="none" />
        <path d="M23 265H254V226H504" stroke="#607480" strokeWidth="54" fill="none" />
        <path d="M23 265H254V226H504" stroke="#a1d9fa" strokeWidth="38" fill="none" />
        {on && <Wire d="M23 265H254V226H504" on />}
        {[178, 302].map((x) => (
          <rect key={x} x={x} y="105" width="44" height="90" rx="8" fill={on ? hot : '#995933'} />
        ))}
        <g className="part-slide" style={{ transform: on ? 'translateY(-46px)' : '' }}>
          <rect x="235" y="105" width="51" height="137" fill="#778795" />
          <rect x="228" y="237" width="64" height="13" fill={ink} />
        </g>
        <text x="352" y="178">
          Plunger
        </text>
        <text x="282" y="298">
          Seat
        </text>
        {mode > 1 && (
          <>
            <Wire d="M28 360H220M304 360H498" on={on} />
            <rect x="220" y="334" width="84" height="52" stroke={ink} fill="white" strokeWidth="3" />
            <path d="M220 386L304 334" stroke={ink} strokeWidth="3" />
            <text x="23" y="350">
              24 V
            </text>
            <text x="185" y="348">
              1
            </text>
            <text x="315" y="348">
              2
            </text>
            <text x="462" y="350">
              0 V
            </text>
            <text x="187" y="408">
              Y1 · {on ? 'open' : 'shut'}
            </text>
          </>
        )}
      </>
    );
  return (
    <>
      <text x="57" y="43">
        Motor
      </text>
      <text x="370" y="43">
        Pump
      </text>
      <path d="M403 160V80H520" fill="none" stroke="#a1d9fa" strokeWidth="34" />
      {on && <Wire d="M403 160V80H520" on />}
      <path d="M126 176H409" stroke="#698293" strokeWidth="22" />
      <rect x="237" y="149" width="54" height="54" rx="9" fill="#c3853a" />
      {[126, 402].map((x, i) => (
        <g key={x} transform={'translate(' + x + ' 176)'}>
          <circle r="92" stroke={i ? '#286488' : '#a7592c'} strokeWidth="18" fill="#dbe7ee" />
          <g>
            {on && (
              <animateTransform
                attributeName="transform"
                type="rotate"
                from="0"
                to="360"
                dur="1.5s"
                repeatCount="indefinite"
              />
            )}
            {Array.from({ length: i ? 6 : 2 }, (_, j) => (
              <path
                key={j}
                d={i ? 'M0 0Q52 -11 60 45' : 'M0 0H63'}
                stroke={i ? ink : j ? hot : green}
                strokeWidth="19"
                fill="none"
                transform={'rotate(' + j * (i ? 60 : 180) + ')'}
              />
            ))}
          </g>
        </g>
      ))}
      <text x="80" y="306">
        Rotor
      </text>
      <text x="338" y="306">
        Impeller
      </text>
      {mode > 1 && (
        <>
          <text x="22" y="372">
            K2 · T1 T2 T3
          </text>
          <Wire d="M180 349H298 M180 365H298 M180 381H298" on={on} />
          <circle cx="337" cy="365" r="39" stroke={ink} fill="none" strokeWidth="3" />
          <text x="315" y="372">
            M 3~
          </text>
          <text x="399" y="372">
            M1
          </text>
        </>
      )}
    </>
  );
}
function Starter({ v, print }: { v: number; print: boolean }) {
  const coil = v === 1 || v === 3,
    run = v === 1;
  return (
    <>
      <text x="20" y="35">
        {print ? 'L+ · ' : ''}24 V DC
      </text>
      <text x="298" y="35">
        400 V AC
      </text>
      <Wire d="M25 51H222 M25 350H222" />
      <Wire d="M115 51V90 M115 144V173 M115 230V262 M115 311V350" on={coil} />
      <path d="M115 144L87 90M115 230L88 165M115 173H84" stroke={ink} strokeWidth="4" fill="none" />
      {coil && <Wire d="M115 90V144 M115 173H91L115 230" on />}
      <rect x="85" y="262" width="60" height="49" stroke={ink} fill={coil ? '#a1edcb' : 'white'} strokeWidth="3" />
      <text x="20" y="122">
        -S1
      </text>
      <text x="20" y="210">
        -F2
      </text>
      <text x="20" y="293">
        -K2
      </text>
      {['13', '14', '95', '96', 'A1', 'A2'].map((s, i) => (
        <text key={i} x="152" y={[98, 149, 180, 236, 272, 321][i]}>
          {s}
        </text>
      ))}
      <text x="25" y="382">
        {print ? 'M · ' : ''}0 V
      </text>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={'translate(' + (313 + 72 * i) + ' 0)'}>
          <text x="-13" y="68">
            L{i + 1}
          </text>
          <path d="M0 75V152M0 210V310M0 210L-24 152" stroke={ink} fill="none" strokeWidth="4" />
          <rect
            x="-12"
            y="237"
            width="24"
            height="34"
            stroke={ink}
            fill={v === 2 ? '#ffb898' : 'white'}
            strokeWidth="3"
          />
          {run && <Wire d="M0 75V310" on />}
        </g>
      ))}
      <text x="227" y="119">
        -Q1
      </text>
      <text x="227" y="189">
        -K2
      </text>
      <text x="227" y="261">
        -F2
      </text>
      <rect x="284" y="92" width="201" height="41" rx="4" fill="white" stroke={ink} strokeWidth="2" />
      <text x="301" y="120">
        {v === 3 ? 'Breaker open' : 'Breaker closed'}
      </text>
      <path d="M313 310L356 332M385 310V328M457 310L414 332" stroke={run ? green : ink} fill="none" strokeWidth="4" />
      <circle cx="385" cy="358" r="44" stroke={ink} strokeWidth="3" fill={run ? '#a1edcb' : 'white'} />
      <text x="361" y="365">
        M 3~
      </text>
      <text x="446" y="366">
        -M1
      </text>
      <text x="113" y="384">
        {run ? 'Running' : coil ? 'Coil only' : 'Stopped'}
      </text>
    </>
  );
}
const parts = ['Door', '24 V', 'CPU', 'DI', 'DO', 'Q1', 'K2', 'F2', 'Strip'];
const functions = [
  'Open the training cabinet.',
  'Supplies the rack and coil.',
  'Runs the stored instructions.',
  'Receives the Start wire.',
  'Switches the coil current.',
  'Interrupts the main feed.',
  'Connects the three phases.',
  'Opens 95–96 on overload.',
  'Joins the field cables.',
];
function Cabinet({ v, change }: { v: number; change: (i: number) => void }) {
  return (
    <>
      <defs>
        <linearGradient id="shell" x2="0.8" y2="1">
          <stop stopColor="#f8fafc" />
          <stop offset="1" stopColor="#a1adb5" />
        </linearGradient>
      </defs>
      <rect x="45" y="12" width="440" height="340" rx="8" fill="url(#shell)" stroke="#667786" strokeWidth="7" />
      {[40, 180, 302].map((y) => (
        <g key={y}>
          <path d={'M70 ' + y + 'h390'} stroke="#738391" strokeWidth="20" strokeDasharray="9 3" />
        </g>
      ))}
      {parts.slice(1).map((name, i) => {
        const x = 75 + (i % 4) * 97,
          y = i < 4 ? 59 : 204,
          sel = v === i + 1;
        return (
          <g
            key={name}
            transform={'translate(' + x + ' ' + y + ')'}
            onClick={() => change(i + 1)}
            style={{ cursor: 'pointer' }}
          >
            <path
              d="M25 -18V104M38 -18V104M51 -18V104"
              stroke={sel ? green : i < 4 ? '#3369a0' : '#44515a'}
              strokeWidth="4"
            />
            <rect
              width="79"
              height="89"
              rx="4"
              fill={i > 0 && i !== 4 ? '#303b44' : 'url(#shell)'}
              stroke={sel ? '#008953' : ink}
              strokeWidth={sel ? 6 : 1}
            />
            {[11, 78].flatMap((b) =>
              [13, 31, 49, 67].map((a) => (
                <g key={a + b * 10}>
                  <circle cx={a} cy={b} r="6" fill="#9ea8ae" stroke={ink} />
                  <path d={'M' + (a - 3) + ' ' + (b + 3) + 'l6 -6'} stroke={ink} />
                </g>
              )),
            )}
            <rect x="7" y="25" width="65" height="25" fill="#fff" />
            <text x="39" y="45" textAnchor="middle">
              {name}
            </text>
            <rect
              x="12"
              y="55"
              width={i < 4 ? 10 : 48}
              height="10"
              fill={i < 4 ? '#5ad381' : i === 4 ? '#1875ad' : '#cd7429'}
            />
          </g>
        );
      })}
      <g
        onClick={() => change(1)}
        style={{
          transformOrigin: '43px 0',
          transform: v ? 'scaleX(.07)' : '',
          transition: 'transform .5s',
          cursor: 'pointer',
        }}
      >
        <rect x="43" y="10" width="444" height="343" rx="5" fill="url(#shell)" stroke="#8998a3" strokeWidth="4" />
        <rect x="432" y="148" width="16" height="80" rx="6" fill={ink} />
        <text x="149" y="151">
          PUMP STATION
        </text>
      </g>
      <text x="24" y="395">
        {parts[v]} · {functions[v]}
      </text>
    </>
  );
}
function Rack({ v, mode }: { v: number; mode: number }) {
  const di = v > 0,
    output = v === 1;
  return (
    <>
      {['Start · 24 V', 'DI · light across gap', 'CPU · copy Start', 'DO · switch', 'K2 · 24 V coil'].map((name, i) => {
        const live = i === 0 ? di : i === 1 ? di : output;
        return (
          <g key={name} transform={'translate(0 ' + (37 + 80 * i) + ')'}>
            <rect
              x="110"
              y="-25"
              width="324"
              height="55"
              fill={live ? '#c2efdb' : 'white'}
              stroke={ink}
              strokeWidth="2"
              rx="5"
            />
            <circle cx="140" cy="2" r="11" fill={live ? green : '#bcc6ce'} />
            <text x="164" y="8">
              {name}
            </text>
            {i < 4 && <Wire d="M274 30V55" on={live} />}
          </g>
        );
      })}
      {mode > 1 && (
        <>
          <text x="20" y="125">
            In 0
          </text>
          <text x="20" y="284">
            Out 0
          </text>
          <text x="20" y="365">
            A1
          </text>
          <text x="450" y="365">
            A2
          </text>
        </>
      )}
    </>
  );
}
function Cycle({ v }: { v: number }) {
  return (
    <>
      {['Field · Start', 'Input copy', 'Output copy', 'Field · coil'].map((name, i) => {
        const up = v >= i + 1 && v < i + 5;
        return (
          <g key={i} transform={'translate(0 ' + (43 + i * 86) + ')'}>
            <rect
              x="34"
              y="-28"
              width="460"
              height="64"
              fill={up ? '#cef6e1' : 'white'}
              stroke={v % 4 === (i + 1) % 4 && v ? green : '#9faebb'}
              strokeWidth="3"
              rx="8"
            />
            <text x="54" y="12">
              {name}
            </text>
            <text x="375" y="12">
              {up ? 'ON' : 'OFF'}
            </text>
            <circle cx="453" cy="5" r="13" fill={up ? green : '#c6d0d5'} />
          </g>
        );
      })}
      <text x="32" y="394">
        {
          [
            'At rest',
            'Press between reads',
            'Read inputs',
            'Run the rule',
            'Write outputs',
            'Finger comes off',
            'Read again',
            'Run again',
            'Write again',
          ][v]
        }
      </text>
    </>
  );
}
function TimeChart({ v, mode }: { v: number; mode: number }) {
  const delay = mode === 3 ? 2 : mode === 4 ? v : 0;
  return (
    <>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <g key={i} transform={'translate(' + (114 + i * 62) + ' 0)'}>
          <text x="0" y="46" textAnchor="middle">
            {i * 10}
          </text>
          <path d="M0 64V378" stroke="#ccd4da" strokeWidth="2" strokeDasharray="5 6" />
        </g>
      ))}
      <text x="28" y="46">
        ms
      </text>
      {['S1', 'H1'].slice(0, mode === 1 ? 1 : 2).map((tag, i) => (
        <g key={tag} transform={'translate(0 ' + (107 + i * 155) + ')'}>
          <text x="20" y="41">
            {tag}
          </text>
          <text x="70" y="6">
            1
          </text>
          <text x="70" y="88">
            0
          </text>
          <path
            d={'M114 82H' + (176 + (i ? delay * 62 : 0)) + 'V0H424V82H486'}
            stroke={i ? green : ink}
            strokeWidth="5"
            fill="none"
          />
        </g>
      ))}
      {mode < 4 ? (
        <path
          className="part-slide"
          style={{ transform: 'translateX(' + v * 62 + 'px)' }}
          d="M114 56V383"
          stroke={hot}
          strokeWidth="3"
        />
      ) : (
        <text x="118" y="401">
          Lamp delay · {delay * 10} ms
        </text>
      )}
    </>
  );
}
function Input({ v, mode, stop }: { v: number; mode: number; stop: boolean }) {
  const nc = v < 3,
    broken = v === 2 || v === 5;
  const high = stop ? v === 0 || v === 4 : mode === 3 ? v === 1 || v === 3 : v === 1;
  const bit = high && (mode !== 3 || v === 3);
  return (
    <>
      <text x="20" y="46">
        {stop
          ? nc
            ? 'NC Stop'
            : 'NO Stop'
          : mode === 3
            ? ['At rest', '2 ms spike', 'Spike gone', '10 ms press'][v]
            : 'Start · input 0'}
      </text>
      <text x="23" y="154">
        24 V
      </text>
      <Wire d={broken ? 'M26 179H123 M169 179H237' : 'M26 179H237'} on={high} />
      {broken && (
        <text x="95" y="224" fill={hot}>
          Break
        </text>
      )}
      <rect x="232" y="69" width="103" height="216" rx="8" fill={ink} />
      <circle cx="284" cy="177" r="29" fill="#b9c9ce" />
      <path d="M266 195L302 159" stroke={ink} strokeWidth="8" />
      <circle cx="284" cy="110" r="14" fill={high ? '#6bfd97' : '#7a8995'} />
      <text x="249" y="246" fill="white">
        DI 0
      </text>
      <Wire d="M335 176H389" on={bit} />
      <rect x="390" y="139" width="107" height="77" rx="4" fill={bit ? '#bff1d4' : '#d7e0e5'} />
      <text x="438" y="183">
        {Number(bit)}
      </text>
      <text x="395" y="114">
        Memory
      </text>
      <text x="19" y="334">
        {mode === 2 ? '%IX0.0 · ' : ''}LED {high ? 'on' : 'off'} · bit {Number(bit)}
      </text>
      {stop && (
        <text x="19" y="377">
          {(nc ? bit : !bit) ? 'Run permitted' : 'Stop requested'}
        </text>
      )}
    </>
  );
}
function Rung({ v, mode }: { v: number; mode: number }) {
  const a = v === 1 || v === 3,
    b = v >= 2,
    pass = mode === 3 ? !a : a,
    live = mode === 1 || pass || (mode === 5 && b);
  function contact(x: number, y: number, closed: boolean, label: string, slash = false) {
    return (
      <g transform={'translate(' + x + ' ' + y + ')'}>
        <text x="-14" y="-45">
          {label}
        </text>
        <path
          d={'M-13 -26V26M13 -26V26' + (slash ? 'M-23 27L23 -27' : '')}
          stroke={closed ? green : ink}
          strokeWidth="5"
        />
        <Wire d="M-70 0H-13 M13 0H70" on={closed} />
      </g>
    );
  }
  return (
    <>
      <text x="34" y="46">
        Left rail
      </text>
      <text x="365" y="46">
        Right rail
      </text>
      <path d="M48 72V339M482 72V339" stroke={ink} strokeWidth="7" />
      <Wire d="M48 161H121" on />
      {mode > 1 ? contact(191, 161, pass, 'S1', mode === 3) : <Wire d="M121 161H261" on />}
      {mode === 5 && (
        <>
          <Wire d="M97 161V284H121 M261 284H288V161" on={b} />
          {contact(191, 284, b, 'S2')}
        </>
      )}
      <Wire d="M261 161H360" on={live} />
      {mode > 3 ? (
        <>
          <text x="381" y="114">
            H1
          </text>
          <path
            d="M382 130Q349 161 382 192M408 130Q441 161 408 192"
            fill="none"
            stroke={live ? green : ink}
            strokeWidth="5"
          />
          <circle cx="395" cy="161" r="15" fill={live ? '#efae2b' : '#c6d0d5'} />
          <Wire d="M423 161H482" on={live} />
        </>
      ) : (
        <Wire d="M360 161H482" on={live} />
      )}
      <text x="34" y="387">
        {mode === 1 ? 'Wire · left to right' : live ? 'Path passes' : 'Path blocked'}
      </text>
    </>
  );
}
function Switches({ v, mode }: { v: number; mode: number }) {
  const on = v === 1;
  return (
    <>
      <text x="23" y="34">
        Roller
      </text>
      <text x="303" y="34">
        Float
      </text>
      <g className="part-slide" style={{ transformOrigin: '116px 204px', transform: on ? 'rotate(42deg)' : '' }}>
        <path d="M116 204V94" stroke="#859499" strokeWidth="14" />
        <circle cx="116" cy="94" r="26" fill={ink} />
        <circle cx="116" cy="94" r="10" fill="white" />
      </g>
      <path
        d="M27 89H83L64 125H27Z"
        fill="#a66432"
        className="part-slide"
        style={{ transform: on ? 'translateX(84px)' : '' }}
      />
      <circle cx="116" cy="205" r="29" fill="#8797ac" />
      <path d="M396 64V269" stroke="#8a999d" strokeWidth="24" />
      <g className="part-slide" style={{ transform: on ? 'translateY(-125px)' : '' }}>
        <rect x="299" y="242" width="195" height={on ? 173 : 41} fill="#b4deef" />
        <rect x="336" y="204" width="120" height="65" rx="14" fill="#eb962b" />
      </g>
      <path d="M396 82V126M396 192V159" stroke={ink} strokeWidth="4" />
      <path
        d="M396 159L396 112"
        stroke={on ? green : ink}
        strokeWidth="6"
        className="part-slide"
        style={{ transformOrigin: '396px 159px', transform: on ? '' : 'rotate(-28deg)' }}
      />
      <text x="25" y="275">
        {on ? 'Cam pushed' : 'At rest'}
      </text>
      {mode > 1 && (
        <>
          <Wire d="M18 355H146 M217 355H324M413 355H508" on={on} />
          <path d="M146 355L217 322" stroke={ink} strokeWidth="4" />
          {on && <Wire d="M146 355H217" on />}
          <rect x="324" y="332" width="89" height="46" stroke={ink} fill={on ? '#beeac9' : 'white'} strokeWidth="3" />
          <text x="21" y="338">
            24 V
          </text>
          <text x="130" y="316">
            13
          </text>
          <text x="210" y="314">
            14
          </text>
          <text x="353" y="362">
            DI
          </text>
          <text x="462" y="339">
            0 V
          </text>
        </>
      )}
    </>
  );
}
function Eyes({ v, mode }: { v: number; mode: number }) {
  const metal = v === 1,
    seen = v !== 0;
  if (mode > 1) {
    const pnp = v < 2,
      sink = v % 2 === 0,
      ok = pnp === sink;
    return (
      <>
        <text x="21" y="58">
          {pnp ? 'PNP' : 'NPN'} · target present
        </text>
        <text x="317" y="58">
          {sink ? 'Sinking' : 'Sourcing'}
        </text>
        <rect x="22" y="91" width="157" height="210" rx="8" fill={ink} />
        <rect x="335" y="91" width="164" height="210" rx="8" fill={ink} />
        <Wire d="M179 196H335" on={ok} />
        <path d={'M179 196H112L70 ' + (pnp ? 148 : 242)} stroke="white" fill="none" strokeWidth="4" />
        <text x="40" y="130" fill="white">
          1 · 24 V
        </text>
        <text x="40" y="276" fill="white">
          3 · 0 V
        </text>
        <text x="187" y="174">
          4 · black
        </text>
        <text x="351" y="180" fill="white">
          I0
        </text>
        <circle cx="425" cy="196" r="20" fill={ok ? '#73efab' : '#546378'} />
        <text x="349" y="267" fill="white">
          COM · {sink ? '0' : '24'} V
        </text>
        <text x="34" y="363">
          {ok ? 'Current flows · input on' : 'No difference · input off'}
        </text>
      </>
    );
  }
  return (
    <>
      <text x="30" y="42">
        Inductive
      </text>
      <text x="312" y="42">
        Through beam
      </text>
      <rect x="42" y="219" width="137" height="117" fill={ink} rx="10" />
      {[1, 2, 3, 4].map((i) => (
        <path key={i} d={'M65 ' + (218 + i * 18) + 'h90'} stroke="#df994a" strokeWidth="10" />
      ))}
      {[1, 2, 3].map((i) => (
        <ellipse
          key={i}
          cx="110"
          cy="207"
          rx={i * 27}
          ry={metal ? i * 11 : i * 34}
          fill="none"
          stroke={green}
          strokeWidth="3"
          strokeDasharray="7 6"
        />
      ))}
      <path d={seen ? 'M280 187H354' : 'M280 187H467'} stroke={hot} strokeWidth="6" />
      {[238, 458].map((x) => (
        <rect key={x} x={x} y="135" width="50" height="102" fill={ink} rx="6" />
      ))}
      <g className="part-slide" style={{ transform: seen ? '' : 'translateY(-235px)' }}>
        <rect x="41" y="105" width="135" height="88" fill={metal ? '#83949f' : '#c89652'} />
        <rect x="353" y="111" width="60" height="121" fill={metal ? '#83949f' : '#c89652'} />
      </g>
      <text x="24" y="381">
        {metal ? 'Damped · on' : 'Oscillating'}
      </text>
      <text x="282" y="381">
        {seen ? 'Blocked · on' : 'Light received'}
      </text>
    </>
  );
}
function Syntax({ lines, v }: { lines: string[][]; v: number }) {
  const [st, c, token, values, note] = lines[v];
  const x = st.indexOf(token);
  return (
    <>
      <text x="20" y="40">
        Structured Text
      </text>
      <text x="291" y="40">
        C
      </text>
      <path d="M265 22V225" stroke="#adbfca" strokeWidth="2" />
      <rect x={19 + x * 10.25} y="98" width={token.length * 10.25 + 3} height="33" fill="#9be6c7" rx="3" />
      <text x="20" y="121" fontSize="17">
        {st}
      </text>
      <text x="281" y="121" fontSize="17">
        {c}
      </text>
      <text x="20" y="203" fill={green}>
        {note}
      </text>
      <rect x="16" y="251" width="498" height="130" rx="8" fill={ink} />
      <text x="36" y="290" fill="#a2c6de">
        Memory · step {v + 1}/{lines.length}
      </text>
      <text x="36" y="347" fill="white">
        {values}
      </text>
    </>
  );
}
function Level({ v, mode }: { v: number; mode: number }) {
  const ma = [4, 12, 20, 0, 21][v],
    pct = [0, 50, 100, 50, 50][v],
    valid = v < 3;
  return (
    <>
      <rect x="32" y={251 - pct * 1.95} width="186" height={pct * 1.95} fill="#8ecce7" className="part-slide" />
      <path d="M32 44V251H218V44" stroke={ink} strokeWidth="7" fill="none" />
      <text x="54" y="33">
        {pct}% water
      </text>
      <path d={'M218 185Q' + (218 + pct * 0.78) + ' 213 218 245'} fill="none" stroke={hot} strokeWidth="7" />
      <text x="43" y="291">
        Diaphragm
      </text>
      <Wire d={v === 3 ? 'M247 210H290 M333 210H385' : 'M247 210H385'} on={ma > 0} />
      <rect x="365" y="69" width="144" height="197" rx="8" fill={ink} />
      <text x="396" y="113" fill="white">
        {ma} mA
      </text>
      <text x="391" y="178" fill="white">
        {mode === 1 ? 'Input' : Math.round((ma * 27648) / 20)}
      </text>
      <text x="385" y="224" fill="white">
        {mode === 1 ? 'current' : 'counts'}
      </text>
      {mode > 1 && (
        <>
          <Wire d="M28 364H149 M223 364H342 M421 364H508" on={ma > 0} />
          <circle cx="186" cy="364" r="37" fill="white" stroke={ink} strokeWidth="3" />
          <text x="167" y="371">
            LT1
          </text>
          <rect x="342" y="341" width="79" height="46" stroke={ink} strokeWidth="3" fill="white" />
          <text x="365" y="372">
            AI
          </text>
          <text x="26" y="346">
            24 V
          </text>
          <text x="470" y="346">
            0 V
          </text>
          <text x="123" y="335">
            +
          </text>
          <text x="236" y="335">
            −
          </text>
          <text x="269" y="305" fill={valid ? green : hot}>
            {valid ? 'In range' : 'Check signal'}
          </text>
        </>
      )}
    </>
  );
}
function picture(card: FieldCard, v: number, change: (i: number) => void) {
  const { scene, mode } = card;
  if (scene === 'drive' || scene === 'valve') return <Drive v={v} mode={mode} valve={scene === 'valve'} />;
  if (scene === 'starter' || scene === 'print') return <Starter v={v} print={scene === 'print'} />;
  if (scene === 'rack') return <Rack v={v} mode={mode} />;
  if (scene === 'cabinet') return <Cabinet v={v} change={change} />;
  if (scene === 'cycle') return <Cycle v={v} />;
  if (scene === 'time') return <TimeChart v={v} mode={mode} />;
  if (scene === 'input' || scene === 'stopWire') return <Input v={v} mode={mode} stop={scene === 'stopWire'} />;
  if (scene === 'rungs') return <Rung v={v} mode={mode} />;
  if (scene === 'switches') return <Switches v={v} mode={mode} />;
  if (scene === 'eyes') return <Eyes v={v} mode={mode} />;
  if (scene === 'syntax') return <Syntax v={v} lines={card.lines!} />;
  if (scene === 'level') return <Level v={v} mode={mode} />;
  return <Protection v={v} mode={mode} />;
}
function Demonstration({ card, onPass }: { card: FieldCard; onPass: (sol: boolean) => void }) {
  const [v, set] = useState(0),
    [past, record] = useState<number[]>([]),
    [hint, reveal] = useState(false),
    [playing, play] = useState(false);
  const { goal, scene, controls, mode } = card;
  const done = !!goal && past.length === goal.length;
  const audible = useAudible();
  useEffect(() => {
    if (!audible || !['drive', 'starter', 'print'].includes(scene) || v !== 1) return;
    const voice = machineVoice('motor');
    voice.update(0.83, 0.62);
    return () => voice.stop();
  }, [audible, v, scene]);
  const previous = useRef(v);
  useEffect(() => {
    const before = previous.current;
    previous.current = v;
    if (before === v) return;
    if (scene === 'starter' || scene === 'print') {
      const energized = (position: number) => position === 1 || position === 3;
      if (energized(before) !== energized(v)) cue(energized(v) ? 'close' : 'open');
      else cue(v > 1 ? 'trip' : 'tick');
    } else if (scene === 'cycle' && v > 0) cue((['write', 'down', 'read', 'execute'] as const)[v % 4]);
    else cue(scene === 'protection' && v ? 'trip' : scene === 'valve' ? 'valve' : scene === 'eyes' ? 'sensor' : 'tick');
  }, [scene, v]);
  function change(i: number) {
    play(false);
    set(i);
    if (goal && !done) {
      const next = [...past, i];
      if (i === goal[past.length]) {
        record(next);
        if (next.length === goal.length) {
          cue('correct');
          onPass(hint);
        }
      } else record(i === goal[0] ? [i] : []);
    }
  }
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => set((n) => (n + 1) % controls.length), 1800);
    return () => clearInterval(timer);
  }, [playing, controls]);
  const model = ['protection', 'drive', 'valve', 'rack', 'switches', 'eyes', 'level'].includes(scene);
  return (
    <section className="bench field">
      <h2>{card.title}</h2>
      <div className="bench-layout">
        <div>
          {model && mode === 0 ? (
            <Suspense fallback="Loading model">
              <Equipment
                fallback={<svg viewBox="0 0 530 416">{picture(card, v, change)}</svg>}
                device={scene as Model}
                marked={false}
                active={scene === 'protection' ? v === 2 : v === 1}
                lit={!!v}
                held={scene === 'rack' && v === 2}
              />
            </Suspense>
          ) : (
            <svg viewBox="0 0 530 416" aria-label={card.title}>
              {picture(card, v, change)}
            </svg>
          )}
          <div className="bench-row">
            {controls.map((name, i) => (
              <button key={i} aria-pressed={i === v} onClick={() => change(i)}>
                {name}
              </button>
            ))}
            {!goal && controls.length > 1 && (
              <button onClick={() => play(!playing)}>{playing ? 'Pause' : 'Play'}</button>
            )}
          </div>
        </div>
        <div>
          <Markdown>{card.body}</Markdown>
          {model && mode === 2 && !goal && (
            <Suspense fallback="Loading model">
              <Equipment
                fallback={<svg viewBox="0 0 530 416">{picture(card, v, change)}</svg>}
                device={scene as Model}
                marked
                active={scene === 'protection' ? v === 2 : v === 1}
                lit={!!v}
                held={scene === 'rack' && v === 2}
              />
            </Suspense>
          )}
          {goal && (
            <>
              <div className="state" role="status">
                {done
                  ? 'Test passed'
                  : past.length
                    ? 'Step ' + past.length + ' of ' + goal.length + ' complete'
                    : 'Start the test · ' + goal.length + ' steps'}
              </div>
              <div className="bench-row">
                <button onClick={() => reveal(true)}>See solution</button>
              </div>
              {hint && <Markdown>{card.solution!}</Markdown>}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
function Repair({ card, onPass }: { card: FieldCard; onPass: (sol: boolean) => void }) {
  const [job, call] = useState(0),
    [cleared, fix] = useState<number[]>([]),
    [hint, show] = useState(false),
    [message, report] = useState('');
  const state = diagnostic(job, cleared);
  function choose(i: number) {
    const next = diagnostic(job, [...cleared, i]);
    if (JSON.stringify(next.readings) === JSON.stringify(state.readings)) {
      report('No change. Compare command, delivery and the measured level.');
      cue('retry');
      return;
    }
    fix([...cleared, i]);
    cue(next.solved ? 'correct' : 'tick');
    report(
      next.solved
        ? job === 2
          ? 'Test passed'
          : 'Restored. Compare the readings before taking the next call.'
        : 'One fault cleared. Check the other inputs.',
    );
    if (next.solved && job === 2) onPass(hint);
  }
  return (
    <section className="bench field">
      <h2>
        Call {job + 1} of 3 · {['Missing measurement', 'No delivery', 'Two broken signals'][job]}
      </h2>
      <div className="bench-layout">
        <div>
          <svg viewBox="0 0 530 350">
            <rect width="530" height="350" rx="14" fill={ink} />
            {state.readings.map(([label, value], i) => (
              <g key={label} transform={'translate(0 ' + (37 + i * 46) + ')'}>
                <text x="25" fill="#e1edf6">
                  {
                    [
                      'Water after 1 s',
                      'Raw input',
                      'Upper float',
                      'Lower float',
                      'Pump command',
                      'Water delivery',
                      'Alarm',
                    ][i]
                  }
                </text>
                <text x="490" textAnchor="end" fill="#91f0ca">
                  {value + (i === 0 ? '%' : '')}
                </text>
              </g>
            ))}
          </svg>
          <div className="bench-row">
            {card.controls.map((name, i) => (
              <button key={i} disabled={state.solved || cleared.includes(i)} onClick={() => choose(i)}>
                {name}
              </button>
            ))}
          </div>
        </div>
        <div>
          <Markdown>{card.body}</Markdown>
          <p>Starting level · {[50, 82, 95][job]}%</p>
          <div role="status">{message}</div>
          <div className="bench-row">
            {state.solved && job < 2 && (
              <button
                className="action"
                onClick={() => {
                  call(job + 1);
                  fix([]);
                  report('');
                }}
              >
                Next call
              </button>
            )}
            <button onClick={() => show(true)}>See solution</button>
          </div>
          {hint && <Markdown>{card.solution!}</Markdown>}
        </div>
      </div>
    </section>
  );
}
export function Field(props: { card: FieldCard; onPass: (sol: boolean) => void }) {
  return props.card.scene === 'repair' ? <Repair {...props} /> : <Demonstration {...props} />;
}
