import { useEffect, useState } from 'react';
import { api } from '../api';
import { go, useLoad } from '../hooks';
import { SOAP_KEYS, type Soap, type SoapKey, type Visit } from '../types';
import { ErrorBox, Info, Loading } from '../components/Notice';
import { flagText, when } from '../util';

const LABEL: Record<SoapKey, string> = { subjective: 'Subjective (what the patient reports)', objective: 'Objective (findings)', assessment: 'Assessment', plan: 'Plan' };

export function VisitPage({ id }: { id: string }) {
  const { data: visit, setData, error, loading, retry } = useLoad(() => api.visit(id).then((r) => r.visit), [id]);
  const [genBusy, setGenBusy] = useState(false);
  const [genError, setGenError] = useState('');
  const [draft, setDraft] = useState<Soap | null>(null);
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [message, setMessage] = useState('');

  async function generate(regenerate = false) {
    setGenBusy(true);
    setGenError('');
    try {
      const r = await api.makeSoap(id, regenerate);
      setData(r.visit);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setGenBusy(false);
    }
  }

  // A recording that has no note yet gets one as soon as the screen opens.
  useEffect(() => {
    if (visit && visit.status === 'transcribed' && !genBusy && !genError) void generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visit?.id, visit?.status]);

  useEffect(() => { if (visit?.soap) setDraft(visit.soap); }, [visit?.id, visit?.soap]);

  async function save(approve: boolean) {
    if (!draft || !visit) return;
    setSaveBusy(true);
    setSaveError('');
    setMessage('');
    try {
      const r = await api.saveVisit(visit.id, draft, approve);
      setData(r.visit);
      setMessage(approve ? 'Approved and saved to the patient history.' : 'Draft saved.');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSaveBusy(false);
    }
  }

  async function remove() {
    if (!visit || !window.confirm('Delete this unapproved note?')) return;
    try { await api.deleteVisit(visit.id); go(`patient/${visit.patient_id}`); } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Something went wrong.');
    }
  }

  if (loading && !visit) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={retry} />;
  if (!visit) return null;
  const approved = visit.status === 'approved';

  return (
    <>
      <p><a href={`#/patient/${visit.patient_id}`}>‹ Back to patient</a></p>
      <h1>{approved ? 'Approved note' : 'Review the note'}</h1>
      <p className="muted">{when(visit.created_at)}{approved && visit.approved_at ? ` · approved ${when(visit.approved_at)}` : ''}</p>
      {visit.source === 'sample' && <div className="notice sample" role="status"><strong>SAMPLE NOTE.</strong> This is a made-up ward round for demonstration, not the AI listening to a real recording.</div>}

      {genBusy && <section className="card"><Loading text="Writing the note..." /></section>}
      {genError && <ErrorBox message={genError} onRetry={() => { void generate(); }} retryLabel="Try again" />}

      {visit.soap && draft && (
        <section className="card">
          {!approved && <Info>Read it, change anything, then approve. Anything that was not said is written as &ldquo;Not stated&rdquo;. Nothing is made up.</Info>}
          {visit.flags.length > 0 && (
            <p className="flags">Check: {visit.flags.map((f) => <span className="chip warn" key={f}>{flagText(f)}</span>)}</p>
          )}
          {SOAP_KEYS.map((k) => (
            <div className="field" key={k}>
              <label htmlFor={`soap-${k}`}>{LABEL[k]}</label>
              {approved
                ? <p className={`readonly ${visit.soap?.[k] === 'Not stated' ? 'muted' : ''}`}>{visit.soap?.[k]}</p>
                : <textarea id={`soap-${k}`} rows={k === 'plan' || k === 'subjective' ? 5 : 4} value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} />}
            </div>
          ))}
          {saveError && <ErrorBox message={saveError} onRetry={() => { void save(false); }} />}
          {message && <p className="success" role="status">{message}</p>}
          {!approved && (
            <>
              <button className="btn" type="button" disabled={saveBusy} onClick={() => { void save(true); }}>{saveBusy ? 'Saving...' : 'Approve and save to history'}</button>
              <button className="btn ghost" type="button" disabled={saveBusy} onClick={() => { void save(false); }}>Save draft</button>
              <button className="btn ghost" type="button" disabled={saveBusy || genBusy}
                onClick={() => { if (window.confirm('Write the note again? Your edits will be replaced.')) void generate(true); }}>Write the note again</button>
              <button className="linkish danger" type="button" onClick={() => { void remove(); }}>Delete this note</button>
            </>
          )}
          {approved && <a className="btn" href={`#/patient/${visit.patient_id}`}>Back to patient</a>}
        </section>
      )}

      <Heard visit={visit} />
    </>
  );
}

function Heard({ visit }: { visit: Visit }) {
  return (
    <section className="card">
      <h2>What was heard</h2>
      {visit.replaced.length > 0 && (
        <>
          <p className="muted">Pidgin and ward slang turned into clinical English:</p>
          <ul className="pairs">
            {visit.replaced.map((r) => (
              <li key={r.heard}><span>&ldquo;{r.heard}&rdquo;</span> <span aria-hidden="true">→</span><span className="sr"> understood as </span> <strong>{r.understood}</strong>{r.confidence === 'low' ? <span className="chip warn">check</span> : null}</li>
            ))}
          </ul>
        </>
      )}
      <details>
        <summary>Transcript as heard</summary>
        <p className="transcript">{visit.transcript}</p>
      </details>
      <details>
        <summary>Transcript in clinical English</summary>
        <p className="transcript">{visit.normalized}</p>
      </details>
    </section>
  );
}
