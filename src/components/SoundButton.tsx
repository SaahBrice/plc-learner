import { toggleMute, useMuted } from '../lib/audio/sound';

export function SoundButton() {
  const muted = useMuted();
  const action = muted ? 'Unmute course sounds' : 'Mute course sounds';
  return (
    <button type="button" className="icon-btn" style={{ flexShrink: 0, display: 'grid', placeItems: 'center' }}
      title={action} aria-label={action} onClick={toggleMute}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 9h4l5-4v14l-5-4H3Z" />
        <path d={muted ? 'm16 9 6 6m0-6-6 6' : 'M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14'} />
      </svg>
    </button>
  );
}
