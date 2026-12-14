import { useEffect, useRef } from 'react';
import { transitions, type SoundFrame } from './events';
import { audible, cue, machineVoice, useAudible } from './sound';

const tracks = ['motor', 'belt', 'water'] as const;
type Voices = Partial<Record<typeof tracks[number], ReturnType<typeof machineVoice>>>;

/** Observe committed frames only. Grading and invisible scenarios never create voices. */
export function useMachine(source: object, read: () => SoundFrame, running: boolean) {
  const enabled = useAudible();
  const voices = useRef<Voices>({});
  const last = useRef<SoundFrame>();
  const impact = useRef<number>();

  useEffect(() => () => {
    for (const track of Object.values(voices.current)) track.stop();
    voices.current = {};
    last.current = undefined;
    window.clearTimeout(impact.current);
  }, [source, enabled]);

  useEffect(() => {
    if (!enabled || !audible()) return;
    const frame = read();
    if (last.current) {
      for (const event of transitions(last.current, frame)) {
        if (event === 'box' && running) {
          window.clearTimeout(impact.current);
          impact.current = window.setTimeout(() => cue('box'), 350);
        } else cue(event);
      }
    }
    last.current = frame;
    if (!running) window.clearTimeout(impact.current);
    for (const kind of tracks) {
      const speed = frame[kind];
      if (running && speed > 0) {
        const voice = voices.current[kind] ??= machineVoice(kind);
        voice.update(speed, frame.load);
      } else if (voices.current[kind]) {
        voices.current[kind].stop();
        delete voices.current[kind];
      }
    }
  });
}
