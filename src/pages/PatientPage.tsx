import { api } from '../api';
import { useEffect } from 'react';
import { cachePatient, cachedPatients } from '../storage';
import { useLoad } from '../hooks';
import { ErrorBox, Loading } from '../components/Notice';
import { PendingPanel } from '../components/PendingPanel';
import { when } from '../util';

const STATUS_TEXT = { transcribed: 'Needs a note', draft: 'Draft: to review', approved: 'Approved' } as const;

export function PatientPage({ id }: { id: string }) {
  const { data, error, loading, retry } = useLoad(() => api.patient(id), [id]);
  // With no connection the history cannot load, but the doctor can still record and see
  // what is waiting on the phone, using the patient details remembered from the last visit.
  useEffect(() => { if (data) cachePatient(data.patient); }, [data]);
  const patient = data?.patient ?? cachedPatients().find((p) => p.id === id) ?? null;
  return (
    <>
      <p><a href="#/">‹ All patients</a></p>
      {loading && !patient && <Loading />}
      {error && <ErrorBox message={patient && !data ? `${error} Showing the details saved on this phone.` : error} onRetry={retry} />}
      {patient && (
        <>
          <div className="patient-head">
            <p className="eyebrow">Patient</p>
            <h1>{patient.name}</h1>
            <dl className="facts">
              <div><dt>Age / sex</dt><dd>{[patient.age !== null ? patient.age : '–', patient.sex ? patient.sex[0].toUpperCase() : '–'].join(' / ')}</dd></div>
              <div><dt>Ward</dt><dd>{patient.ward || '–'}</dd></div>
              <div><dt>Bed</dt><dd>{patient.bed || '–'}</dd></div>
            </dl>
          </div>
          <a className="btn" href={`#/record/${id}`}>Record a ward round</a>
          <PendingPanel patientId={id} />
          <h2>Visit history</h2>
          {loading && !data && <Loading />}
          {data && data.visits.length === 0 && <p className="muted">No rounds recorded yet.</p>}
          <ul className="list cards">
            {(data?.visits ?? []).map((v) => (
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
