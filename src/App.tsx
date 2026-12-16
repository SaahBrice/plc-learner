import { SoundButton } from './components/SoundButton';
import { listenForAudio } from './lib/audio/sound';
import { useEffect, useState } from 'react';
import { NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { api } from './lib/api';
import { useProgress } from './lib/progress';
import { Drill, DrillRun } from './pages/Drill';
import { Home } from './pages/Home';
import { Lab } from './pages/Lab';
import { LessonPage } from './pages/Lesson';
import { Review } from './pages/Review';

export default function App() {
  const { progress, setProgress, openMistakes } = useProgress();
  useEffect(listenForAudio, []);
  const [menu, setMenu] = useState(false);
  const path = useLocation().pathname;
  const inLesson = path.startsWith('/lesson') || path.startsWith('/practice') || path.startsWith('/drill/go');
  const n = openMistakes();

  return (
    <div className="app">
      {!inLesson && (
        <header className="topbar">
          <NavLink to="/" className="logo">
            <span className="logo-mark">⊣⊢</span> PLC Learner
          </NavLink>
          <nav>
            <NavLink to="/" end>
              Learn
            </NavLink>
            <NavLink to="/drill">Drill</NavLink>
            <NavLink to="/lab">Lab</NavLink>
            <NavLink to="/review">Review{n > 0 && <span className="badge">{n}</span>}</NavLink>
          </nav>
          <div className="topbar-right">
            <SoundButton />
            {progress && (
              <span className="streak" title="Days in a row">
                🔥 {progress.streak.days}
              </span>
            )}
            <div className="menu-wrap">
              <button className="icon-btn" onClick={() => setMenu(!menu)} title="Settings">
                ⚙
              </button>
              {menu && progress && (
                <div className="menu" onMouseLeave={() => setMenu(false)}>
                  <label className="menu-item">
                    <input type="checkbox" checked={progress.freeNav} onChange={async (e) => setProgress(await api.freeNav(e.target.checked))} />
                    Unlock all lessons (free navigation)
                  </label>
                  <button
                    className="menu-item"
                    onClick={() => {
                      const blob = new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' });
                      const a = document.createElement('a');
                      a.href = URL.createObjectURL(blob);
                      a.download = `plc-progress-${new Date().toISOString().slice(0, 10)}.json`;
                      a.click();
                      URL.revokeObjectURL(a.href);
                      setMenu(false);
                    }}
                  >
                    Export progress
                  </button>
                  <label className="menu-item">
                    Import progress…
                    <input
                      type="file"
                      accept="application/json,.json"
                      hidden
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        try {
                          const data = JSON.parse(await file.text());
                          if (!data || typeof data !== 'object' || !data.lessons) throw new Error('not a progress file');
                          if (confirm('Replace the progress here with the progress in this file?')) setProgress(await api.importAll(data));
                        } catch {
                          alert('That file is not a progress export from this course.');
                        }
                        setMenu(false);
                      }}
                    />
                  </label>
                  <button
                    className="menu-item danger"
                    onClick={async () => {
                      if (confirm('Erase all lesson progress? Your Lab programs are kept.')) setProgress(await api.reset());
                      setMenu(false);
                    }}
                  >
                    Reset progress…
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
      )}
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/lesson/:id" element={<LessonPage />} />
          <Route path="/practice" element={<Review key="practice" practice />} />
          <Route path="/review" element={<Review key="review" />} />
          <Route path="/drill" element={<Drill />} />
          <Route path="/drill/go" element={<DrillRun />} />
          <Route path="/lab" element={<Lab />} />
        </Routes>
      </main>
    </div>
  );
}
