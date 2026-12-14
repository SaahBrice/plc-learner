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
