// One gesture-unlocked Web Audio output for the whole course. No network or audio assets.
import { useSyncExternalStore } from 'react';

const key = 'plc.muted';
let muted = false;
try { muted = localStorage.getItem(key) === 'true'; } catch { /* private browsing */ }
let context: AudioContext | undefined;
let output: GainNode | undefined;
let noise: AudioBuffer;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(f => f());
function subscribe(f: () => void) {
  listeners.add(f);
  return () => { listeners.delete(f); };
}
export const useMuted = () => useSyncExternalStore(subscribe, () => muted);
export const audible = () => !muted && !document.hidden && !!output;
export const useAudible = () => useSyncExternalStore(subscribe, audible);

function syncOutput() {
  if (output && !audible()) {
    output.disconnect();
    output = undefined;
    recent.clear();
  }
  if (context && !output && !muted && !document.hidden) {
    output = context.createGain();
    output.gain.value = 0.48;
    output.connect(context.destination);
  }
  notify();
}

function unlock() {
  if (muted || document.hidden || !window.AudioContext) return;
  try {
    if (!context) {
      const ctx = new AudioContext();
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      context = ctx;
      syncOutput();
    }
    if (context.state !== 'running') void context.resume().catch(() => {});
  } catch { /* Audio may be disabled by the browser. The lesson still works. */ }
}

export function listenForAudio() {
  const sync = (e: StorageEvent) => {
    if (e.key !== key) return;
    muted = e.newValue === 'true';
    syncOutput();
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
  window.addEventListener('click', unlock, true);
  window.addEventListener('storage', sync);
  document.addEventListener('visibilitychange', syncOutput);
  return () => {
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('keydown', unlock, true);
    window.removeEventListener('click', unlock, true);
    window.removeEventListener('storage', sync);
    document.removeEventListener('visibilitychange', syncOutput);
    output?.disconnect();
    output = undefined;
    void context?.close().catch(() => {});
    context = undefined;
  };
}

export function toggleMute() {
  muted = !muted;
  try { localStorage.setItem(key, String(muted)); } catch { /* session only */ }
  syncOutput();
  if (!muted) {
    unlock();
    cue('tick');
  }
}

export type Cue = 'tick' | 'read' | 'execute' | 'write' | 'run' | 'pause' | 'reset' | 'power'
  | 'correct' | 'retry' | 'finish' | 'fault' | 'down' | 'up' | 'close' | 'open'
  | 'relay' | 'trip' | 'box' | 'sensor' | 'probe' | 'valve' | 'walk' | 'signal';

const notes: Partial<Record<Cue, number[]>> = {
  tick: [740], read: [440], execute: [554], write: [659], run: [392, 587], pause: [494, 370],
  reset: [392, 294], power: [262, 392, 523], correct: [523, 784], retry: [392, 330],
  finish: [523, 659, 784, 1047], fault: [330, 247, 330], sensor: [950],
  probe: [880], walk: [784, 988], signal: [620],
};

function hiss(ctx: AudioContext, target: AudioNode, frequency: number) {
  const source = ctx.createBufferSource();
  source.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = frequency;
  filter.Q.value = 0.85;
  source.connect(filter).connect(target);
  return source;
}

const recent = new Map<Cue, number>();
export function cue(name: Cue) {
  const ctx = context;
  const bus = output;
  if (!ctx || !bus || !audible()) return;
  const now = ctx.currentTime;
  // Coalesce simultaneous switches, and bound chatter at high simulation speeds.
  if (now - (recent.get(name) ?? -1) < 0.075) return;
  recent.set(name, now);
  const pulse = (hz: number, level: number, duration: number, offset = 0, noisy = false, endHz = hz) => {
    const start = now + offset;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(level, start + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    gain.connect(bus);
    let source: AudioScheduledSourceNode;
    if (noisy) source = hiss(ctx, gain, hz);
    else {
      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(hz, start);
      osc.frequency.exponentialRampToValueAtTime(endHz, start + duration);
      osc.connect(gain);
      source = osc;
    }
    source.start(start);
    source.stop(start + duration + 0.01);
  };
  const melody = notes[name];
  if (melody) {
    const short = melody.length === 1;
    melody.forEach((hz, i) => pulse(hz, short ? 0.095 : 0.16, short ? 0.085 : 0.29, i * 0.105));
    return;
  }
  if (name === 'close' || name === 'open' || name === 'trip') {
    // Armature impact, cabinet resonance and a lighter spring rebound.
    const f = name === 'close' ? 158 : name === 'trip' ? 255 : 205;
    pulse(f * 9, 0.54, 0.068, 0, true);
    pulse(f, 0.35, 0.17, 0, false, f * 0.62);
    pulse(f * 3.17, 0.12, 0.115);
    pulse(f * 7, 0.27, 0.056, name === 'trip' ? 0.09 : 0.029, true);
  } else if (name === 'box') {
    pulse(117, 0.32, 0.2, 0, false, 58);
    pulse(760, 0.46, 0.24, 0, true);
    pulse(180, 0.09, 0.1, 0.095);
  } else {
    const f = name === 'down' ? 460 : name === 'up' ? 740 : name === 'valve' ? 275 : 605;
    pulse(f * 4.5, 0.31, 0.055, 0, true);
    pulse(f, 0.15, 0.068, 0, false, f * 0.66);
    if (name === 'valve') pulse(1700, 0.21, 0.32, 0.03, true);
  }
}

/** A continuously adjustable sound owned by one mounted simulation. */
export function machineVoice(kind: 'motor' | 'water' | 'belt') {
  const ctx = context!;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.connect(output!);
  const air = hiss(ctx, gain, kind === 'water' ? 1900 : 680);
  air.loop = true;
  air.start();
  // Rotor and fan harmonics rise with speed. The electrical component stays at twice 50 Hz.
  const tones = kind === 'motor' ? [1, 2, 4.03, 8.11].map((ratio, i) => {
    const osc = ctx.createOscillator();
    osc.frequency.value = 42 * ratio;
    const mix = ctx.createGain();
    mix.gain.value = [0.59, 0.34, 0.16, 0.055][i];
    osc.connect(mix).connect(gain);
    osc.start();
    return { osc, ratio };
  }) : [];
  const hum = kind === 'motor' ? ctx.createOscillator() : undefined;
  const humGain = ctx.createGain();
  if (hum) {
    hum.frequency.value = 100;
    humGain.gain.value = 0;
    hum.connect(humGain).connect(gain);
    hum.start();
  }
  let previous = -1;
  let previousLoad = -1;
  return {
    update(speed: number, load: number) {
      if (hum && Math.abs(load - previousLoad) >= 0.005) {
        humGain.gain.setTargetAtTime(load * 0.78, ctx.currentTime, 0.025);
        previousLoad = load;
      }
      if (Math.abs(previous - speed) < 0.001) return;
      const t = ctx.currentTime;
      const f = 42 + speed * 77;
      for (const { osc, ratio } of tones) osc.frequency.setTargetAtTime(f * ratio, t, previous < 0 ? 0.22 : 0.065);
      air.playbackRate.setTargetAtTime(0.6 + speed * 0.55, t, 0.08);
      gain.gain.setTargetAtTime((kind === 'water' ? 0.21 : 0.115) * Math.sqrt(speed), t, 0.045);
      previous = speed;
    },
    stop() {
      const t = ctx.currentTime;
      gain.gain.setTargetAtTime(0, t, 0.012);
      air.stop(t + 0.08);
      hum?.stop(t + 0.08);
      for (const { osc } of tones) osc.stop(t + 0.08);
    },
  };
}

// A continuity tester sounds for exactly as long as the probes see a path.
export function continuityTone(){
  if(!context||!output)return;
  const tone=context.createOscillator(), gain=context.createGain();
  tone.frequency.value=2350;
  gain.gain.value=.055;
  tone.connect(gain).connect(output);
  tone.start();
  return ()=>{tone.stop();tone.disconnect();gain.disconnect()};
}
