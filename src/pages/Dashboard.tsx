import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../api';
import { cachePatient, cachePatients, cachedPatients } from '../storage';
import { go, useLoad, useOnline } from '../hooks';
import type { Patient } from '../types';
import { ErrorBox, Info, Loading } from '../components/Notice';
import { PendingPanel } from '../components/PendingPanel';
import { patientLine, when } from '../util';

export function Dashboard() {
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [adding, setAdding] = useState(false);
  const online = useOnline();

  useEffect(() => { const t = setTimeout(() => setTerm(q.trim()), 250); return () => clearTimeout(t); }, [q]);

  const { data, error, loading, retry } = useLoad(async () => {
    const r = await api.patients(term);
    if (!term) cachePatients(r.patients);
    return r.patients;
  }, [term]);

  // With no connection, show the last list this phone saw so a doctor can still pick a patient.
  const offlineList = !data && error ? cachedPatients().filter((p) => !term || p.name.toLowerCase().includes(term.toLowerCase())) : null;
  const patients: Patient[] = data ?? offlineList ?? [];
  const unfinished = patients.reduce((n, p) => n + (p.unfinished_count || 0), 0);

  return (
    <>
      <p className="eyebrow">Ward round · {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1>Your patients</h1>
      <PendingPanel />
      {unfinished > 0 && <Info>{unfinished} note{unfinished === 1 ? '' : 's'} waiting for your review.</Info>}

      <div className="row">
        <div className="field grow">
          <label htmlFor="search" className="sr">Search patients</label>
          <input id="search" type="search" placeholder="Search by name or ward" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <button className="btn small" type="button" onClick={() => setAdding(!adding)} aria-expanded={adding}>{adding ? 'Close' : 'Add patient'}</button>
      </div>

      {adding && <AddPatient onDone={(p) => { setAdding(false); go(`patient/${p.id}`); }} disabled={!online} />}

      {loading && !data && <Loading text="Loading patients..." />}
      {error && (
        <ErrorBox message={offlineList && offlineList.length ? `${error} Showing the last list saved on this phone.` : error} onRetry={retry} />
      )}
      {!loading && !error && patients.length === 0 && <p className="muted">{term ? 'No patient matches that search.' : 'No patients yet. Add one to start.'}</p>}

      <ul className="list cards">
        {patients.map((p) => (
          <li key={p.id}>
            <a className="item" href={`#/patient/${p.id}`}>
              <span className="bed" aria-label={p.bed ? `Bed ${p.bed}` : 'No bed'}><small>BED</small><b>{p.bed || '–'}</b></span>
              <div className="grow">
                <strong>{p.name}</strong>
                <div className="muted">{patientLine(p) || 'No details yet'}</div>
                {p.last_visit_at && <div className="muted small">Last round {when(p.last_visit_at)}</div>}
              </div>
              {!!p.unfinished_count && <span className="chip warn">{p.unfinished_count} to review</span>}
              <span className="chev" aria-hidden="true">›</span>
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}

function AddPatient({ onDone, disabled }: { onDone: (p: Patient) => void; disabled: boolean }) {
  const [f, setF] = useState({ name: '', age: '', sex: '', ward: '', bed: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { patient } = await api.addPatient(f);
      cachePatient(patient);
      onDone(patient);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={submit} noValidate>
      <h2>Add a patient</h2>
      <p className="muted">Use a made-up name. This is a demo.</p>
      <div className="field"><label htmlFor="pname">Name</label><input id="pname" value={f.name} onChange={set('name')} autoComplete="off" /></div>
      <div className="two">
        <div className="field"><label htmlFor="page">Age</label><input id="page" inputMode="numeric" value={f.age} onChange={set('age')} /></div>
        <div className="field"><label htmlFor="psex">Sex</label>
          <select id="psex" value={f.sex} onChange={set('sex')}>
            <option value="">Not stated</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option>
          </select>
        </div>
      </div>
      <div className="two">
        <div className="field"><label htmlFor="pward">Ward</label><input id="pward" value={f.ward} onChange={set('ward')} /></div>
        <div className="field"><label htmlFor="pbed">Bed</label><input id="pbed" value={f.bed} onChange={set('bed')} /></div>
      </div>
      {error && <ErrorBox message={error} />}
      {disabled && <p className="muted">You are offline. Adding a patient needs the internet.</p>}
      <button className="btn" type="submit" disabled={busy || disabled}>{busy ? 'Saving...' : 'Save patient'}</button>
    </form>
  );
}
