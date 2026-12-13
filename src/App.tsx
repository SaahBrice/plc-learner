import { Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { Lab } from './pages/Lab';

export default function App() {
  return (
    <div className="app">
      <header className="topbar">
        <NavLink to="/" className="logo">
          <span className="logo-mark">⊣⊢</span> PLC Learner
        </NavLink>
        <nav>
          <NavLink to="/lab">Lab</NavLink>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Navigate to="/lab" replace />} />
          <Route path="/lab" element={<Lab />} />
        </Routes>
      </main>
    </div>
  );
}
