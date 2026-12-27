import { api } from '../api';
import { useLoad } from '../hooks';
import { ErrorBox, Loading } from '../components/Notice';
import { PendingPanel } from '../components/PendingPanel';
import { patientLine, when } from '../util';

const STATUS_TEXT = { transcribed: 'Needs a note', draft: 'Draft: to review', approved: 'Approved' } as const;

export function PatientPage({ id }: { id: string }) {
  const { data, error, loading, retry } = useLoad(() => api.patient(id), [id]);
  return (
    <>
      <p><a href="#/">‹ All patients</a></p>
      {loading && !data && <Loading />}
      {error && <ErrorBox message={error} onRetry={retry} />}
      {data && (
        <>
          <h1>{data.patient.name}</h1>
          <p className="muted">{patientLine(data.patient) || 'No details yet'}</p>
          <a className="btn" href={`#/record/${id}`}>Record a ward round</a>
          <PendingPanel patientId={id} />
          <h2>Visit history</h2>
          {data.visits.length === 0 && <p className="muted">No rounds recorded yet.</p>}
          <ul className="list cards">
            {data.visits.map((v) => (
              <li key={v.id}>
                <a className="item" href={`#/visit/${v.id}`}>
                  <div className="grow">
                    <strong>{when(v.created_at)}</strong>
                    <div className="muted">{v.summary && v.summary !== 'Not stated' ? `Assessment: ${v.summary}` : 'Assessment: not stated'}</div>
                  </div>
                  {v.source === 'sample' && <span className="chip off">Sample</span>}
                  <span className={`chip ${v.status === 'approved' ? 'ok' : 'warn'}`}>{STATUS_TEXT[v.status]}</span>
                  <span className="chev" aria-hidden="true">›</span>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
