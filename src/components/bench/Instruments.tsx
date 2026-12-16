import { useEffect } from 'react';
import { continuityTone, useAudible } from '../../lib/audio/sound';

export function Meter({ upper, connected, desk }: { upper: boolean; connected: boolean; desk?: {volts?:number; points:string[]; red:number; black:number} }) {
  const dc=desk?.volts!==undefined
  const enabled = useAudible();
  useEffect(() => (enabled && connected ? continuityTone() : undefined), [enabled, connected]);
  const y = upper ? 112 : 242;
  return (
    <svg viewBox="0 0 550 396" aria-label={dc?"DC voltmeter with two movable probes":"Continuity meter with probes on contact screws"}>
      <defs>
        <linearGradient id="rubber">
          <stop stopColor="#0d1319" />
          <stop offset=".35" stopColor="#4a5259" />
          <stop offset="1" stopColor="#151b22" />
        </linearGradient>
        <linearGradient id="chromium">
          <stop stopColor="#646f7b" />
          <stop offset=".48" stopColor="#fcfdff" />
          <stop offset="1" stopColor="#657079" />
        </linearGradient>
        <linearGradient id="meter">
          <stop stopColor="#e59306" />
          <stop offset=".18" stopColor="#ffd13c" />
          <stop offset=".85" stopColor="#ffba0a" />
          <stop offset="1" stopColor="#cf7800" />
        </linearGradient>
      </defs>
      <rect x="22" y="12" width="211" height="337" rx="26" fill="url(#meter)" />
      <rect x="35" y="23" width="185" height="313" rx="16" fill="#303941" />
      <g textAnchor="middle" fill="white" fontWeight="bold">
        <text x="128" y="44" fontSize="13">
          DIGITAL MULTIMETER
        </text>
        <rect x="45" y="55" width="165" height="83" rx="5" stroke="#10161a" strokeWidth="6" fill="#c4d2b7" />
        <text x="128" y="112" fontFamily="monospace" fontSize="40" fill="#20312a">
          {dc?desk?.volts+' V':connected ? '0.2 Ω' : 'OL'}
        </text>
        <text x="72" y="77" fontSize="14" fill="#20312a">
          {dc?'DC':'• )))'}
        </text>
        <text x="127" y="165" fontSize="14">
          Ω • )))
        </text>
        <circle cx="128" cy="228" r="52" stroke="black" strokeWidth="4" fill="url(#rubber)" />
        <g transform={dc?"rotate(-90 128 228)":undefined}><rect x="111" y="178" width="34" height="98" rx="11" fill="url(#rubber)" stroke="#191d21" />
        <path d="M128 181 v18" stroke="#ffdf4e" strokeWidth="5" /></g>
        <text x="60" y="222">
          V
        </text>
        <text x="194" y="222">
          A
        </text>
        <text x="86" y="301" fontSize="14">
          COM
        </text>
        <text x="167" y="301" fontSize="14">
          V Ω
        </text>
      </g>
      {desk&&desk.points.map((label,i)=><g key={label} transform={`translate(493 ${81+i*65})`}>
      <rect x="-42" y="-32" width="93" height="63" rx="4" fill="#303941"/>
      <circle r="19" fill="url(#chromium)"/><path d="M-14 0h28M0 -14v28" stroke="#1b2b35" strokeWidth="4"/>
      <text x="34" y="6" fill="white" textAnchor="middle" fontSize="16">{label}</text>
      </g>)}
      {!desk&&[0, 1].map((i) => (
        <g key={i} transform={`translate(429 ${i * 130 + 51})`}>
          <rect width="99" height="126" rx="5" fill="#30373d" />
          <rect x="7" y="6" width="27" height="114" rx="2" fill={i ? '#be3c32' : '#078966'} />
          {[30, 92].map((v) => (
            <g key={v}>
              <circle cx="64" cy={v} r="23" fill="black" />
              <circle cx="64" cy={v} r="18" fill="url(#chromium)" />
              <path d={`M49 ${v}h30m-15 -12v24`} stroke="#282d33" strokeWidth="5" />
            </g>
          ))}
        </g>
      ))}
      {[0, 1].map((i) => {
        const col = i ? '#1a2027' : '#ce2a36',
          x = i ? 86 : 167,
          ty = desk ? 81+65*(i?desk.black:desk.red) : y + (i ? 31 : -31);
        return (
          <g key={i}>
            <path
              d={`M${x} 320 C${x} ${i ? 420 : 380} ${i ? 319 : 265} ${i ? 405 : 380} ${i ? 319 : 265} ${ty + 52} Q${i ? 319 : 265} ${ty} 353 ${ty}`}
              stroke={col}
              strokeWidth="7"
              fill="none"
            />
            <circle cx={x} cy="320" r="14" fill={col} stroke="#0f1319" strokeWidth="3" />
            <g transform={`translate(493 ${ty})`}>
              <path d="M0 0 L-46 -4 V4Z" fill="url(#chromium)" stroke="#485564" />
              <rect x="-155" y="-10" width="117" height="20" rx="9" fill={col} />
              <rect x="-66" y="-19" width="10" height="38" rx="5" fill={col} />
              {[0, 1, 2, 3, 4].map((v) => (
                <path key={v} d={`M${-80 - v * 10} -8v16`} stroke="#ffffff55" strokeWidth="3" />
              ))}
            </g>
          </g>
        );
      })}
    </svg>
  );
}

export function Detail({ down }: { down: boolean }) {
  return (
    <svg viewBox="0 0 540 330" aria-label="Magnified contact section" className="contact-detail">
      {[false, true].map((lower, i) => {
        const hit = lower ? !down : down,
          pivot = lower ? 213 : 287,
          x = down ? 280 : 220;
        return (
          <g key={i} transform={`translate(0 ${99 + 132 * i})`}>
            <rect x="42" y="-60" width="457" height="120" rx="10" fill="#24323d" />
            <path
              d={`M482 -43 H${pivot} v15 M482 43 H${pivot} v-15`}
              fill="none"
              stroke={hit ? '#30dca9' : '#dc9550'}
              strokeWidth="11"
            />
            <path d={`M${pivot} -35 v15 M${pivot} 35 v-15`} stroke="#dce4ec" strokeWidth="10" />
            <path
              className="detail-spring"
              style={{ transform: `scaleX(${down ? 0.71 : 1})` }}
              d="M475 0 h-8 l-9 -15 -18 30 -18 -30 -18 30 -18 -30 -18 30 -18 -30 -18 30 -18 -30 -18 30 -18 -30 -18 30 -18 -30 -12 15 h-11"
              fill="none"
              stroke="#ced5de"
              strokeWidth="4"
            />
            <g className="detail-travel" style={{ transform: `translateX(${x}px)` }}>
              <rect x="-167" y="-11" width="167" height="22" rx="4" fill="#f3ead8" />
              <rect x="-7" y="-36" width="14" height="72" fill={hit ? '#30dca9' : '#dc9550'} />
            </g>
            <text x="65" y="-30" fontSize="17" fontWeight="bold" fill={hit ? '#30dca9' : 'white'}>
              {i ? 'Lower' : 'Upper'} · {hit ? 'closed' : 'gap'}
            </text>
          </g>
        );
      })}
      <g fill="#203344" fontSize="17" fontWeight="bold">
        <text x="44" y="24">
          Plunger
        </text>
        <text x="241" y="24">
          Fixed contacts
        </text>
        <text x="92" y="319">
          Moving bridge
        </text>
        <text x="401" y="319">
          Spring
        </text>
      </g>
      <path
        d={`M109 26 L168 26 V99 M288 28 V72 M180 302 L${down ? 280 : 220} 258 M433 302 L407 231`}
        fill="none"
        stroke="#499ce9"
        strokeWidth="2"
      />
    </svg>
  );
}
