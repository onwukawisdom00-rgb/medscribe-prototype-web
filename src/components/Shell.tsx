import type { ReactNode } from 'react';
import { useOnline, useSampleMode, go } from '../hooks';
import { setSampleMode, clearAuth } from '../storage';

const icon = { viewBox: '0 0 24 24', 'aria-hidden': true } as const;

export function Shell({ children, active }: { children: ReactNode; active?: 'patients' | 'glossary' }) {
  const online = useOnline();
  const sample = useSampleMode();
  return (
    <>
      <header className="top">
        <div className="wrap bar">
          <a className="brand" href="#/" aria-label="MedScribe AI home">
            <img src="/favicon.svg" alt="" width="28" height="28" /><span>MedScribe <b>AI</b></span>
          </a>
          <span className={`status ${online ? '' : 'off'}`}>{online ? 'Online' : 'Offline'}</span>
        </div>
        <div className="wrap modebar">
          <label className="switch">
            <input type="checkbox" checked={sample} onChange={(e) => setSampleMode(e.target.checked)} />
            <span>Sample mode (backup for demos)</span>
          </label>
        </div>
        {sample && <div className="sample-banner" role="status">SAMPLE MODE: new recordings use made-up ward rounds, not the AI. Turn it off for real transcription.</div>}
      </header>
      <main className="wrap page">{children}</main>
      <footer className="wrap foot">Prototype. Fake patient data only.</footer>
      <nav className="nav" aria-label="Main">
        <a href="#/" className={active === 'patients' ? 'on' : ''}>
          <svg {...icon}><circle cx="9" cy="8" r="3.2" /><path d="M3 19c.6-3.4 3-5 6-5s5.4 1.6 6 5" /><path d="M16 5.2a3.2 3.2 0 0 1 0 5.6M18 14.2c1.8.7 2.8 2.3 3 4.8" /></svg>
          Patients
        </a>
        <a href="#/glossary" className={active === 'glossary' ? 'on' : ''}>
          <svg {...icon}><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" /><path d="M5 17a3 3 0 0 1 3-3h11M9 8h6" /></svg>
          Glossary
        </a>
        <button type="button" onClick={() => { clearAuth(); window.dispatchEvent(new Event('medscribe:signed-out')); go(''); }}>
          <svg {...icon}><path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9" /></svg>
          Sign out
        </button>
      </nav>
    </>
  );
}
