import type { ReactNode } from 'react';
import { useOnline, useSampleMode, go } from '../hooks';
import { setSampleMode, clearAuth, getUser } from '../storage';

export function Shell({ children, active }: { children: ReactNode; active?: 'patients' | 'glossary' }) {
  const online = useOnline();
  const sample = useSampleMode();
  const user = getUser();
  return (
    <>
      <header className="top">
        <div className="wrap bar">
          <a className="brand" href="#/" aria-label="MedScribe AI home">
            <img src="/favicon.svg" alt="" width="28" height="28" /><span>MedScribe <b>AI</b></span>
          </a>
          <span className={`chip ${online ? 'ok' : 'off'}`}>{online ? 'Online' : 'Offline'}</span>
        </div>
        <nav className="wrap tabs" aria-label="Main">
          <a href="#/" className={active === 'patients' ? 'on' : ''}>Patients</a>
          <a href="#/glossary" className={active === 'glossary' ? 'on' : ''}>Glossary</a>
          <button type="button" className="linkish" onClick={() => { clearAuth(); window.dispatchEvent(new Event('medscribe:signed-out')); go(''); }}>
            Sign out{user ? ` (${user.name.split(' ')[0]})` : ''}
          </button>
        </nav>
        <div className="wrap modebar">
          <label className="switch">
            <input type="checkbox" checked={sample} onChange={(e) => setSampleMode(e.target.checked)} />
            <span>Sample mode (backup for demos)</span>
          </label>
        </div>
        {sample && <div className="sample-banner" role="status">SAMPLE MODE: new recordings use made-up ward rounds, not the AI. Turn it off for real transcription.</div>}
      </header>
      <main className="wrap page">{children}</main>
      <footer className="wrap foot">Prototype for demonstration. Fake patient data only.</footer>
    </>
  );
}
