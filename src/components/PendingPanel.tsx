import { discard, retry } from '../sync';
import { useOnline, usePending } from '../hooks';
import { when } from '../util';

/** Recordings that are saved on this phone but not yet confirmed by the server. */
export function PendingPanel({ patientId }: { patientId?: string }) {
  const all = usePending();
  const online = useOnline();
  const list = patientId ? all.filter((r) => r.patientId === patientId) : all;
  if (list.length === 0) return null;
  return (
    <section className="card pending" aria-label="Recordings waiting to upload">
      <h2>Waiting to upload ({list.length})</h2>
      <p className="muted">
        {online ? 'These are saved on your phone. They upload by themselves, or press Retry.' : 'You are offline. These are saved on your phone and will upload when the internet is back.'}
      </p>
      <ul className="list">
        {list.map((r) => (
          <li key={r.id}>
            <div className="grow">
              <strong>{r.patientName}</strong>
              <span className="muted"> {when(new Date(r.createdAt).toISOString())}{r.sample ? ' · sample' : ''}</span>
              <div className={`state ${r.status}`}>
                {r.status === 'uploading' ? 'Uploading...' : r.status === 'failed' ? 'Needs attention' : 'Pending'}
                {r.lastError ? `: ${r.lastError}` : ''}
              </div>
            </div>
            <div className="actions">
              <button className="btn small" type="button" disabled={r.status === 'uploading'} onClick={() => { void retry(r.id); }}>Retry</button>
              <button className="btn small ghost" type="button" disabled={r.status === 'uploading'}
                onClick={() => { if (window.confirm('Delete this recording from your phone? It cannot be recovered.')) void discard(r.id); }}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
