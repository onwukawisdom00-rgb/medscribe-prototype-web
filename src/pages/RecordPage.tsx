import { useEffect, useRef, useState } from 'react';
import { api, ApiError } from '../api';
import { toWav } from '../wav';
import { cachedPatients, isSampleMode } from '../storage';
import { go, useLoad, useOnline, useSampleMode } from '../hooks';
import { addRecording, upload } from '../sync';
import { ErrorBox, Info, Loading } from '../components/Notice';
import { newId } from '../util';

type Phase = 'idle' | 'recording' | 'sending' | 'saved-offline' | 'failed';

const MAX_SECONDS = 10 * 60;
const MIME_CHOICES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
const pickMime = () => (typeof MediaRecorder !== 'undefined' ? MIME_CHOICES.find((m) => MediaRecorder.isTypeSupported(m)) : undefined);
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** Bars that move while recording. Pure decoration: it does not read the microphone. */
const Wave = () => <div className="wave" aria-hidden="true">{Array.from({ length: 30 }, (_, i) => <i key={i} />)}</div>;

export function RecordPage({ patientId }: { patientId: string }) {
  const online = useOnline();
  const sample = useSampleMode();
  const cached = cachedPatients().find((p) => p.id === patientId);
  const { data: fetched } = useLoad(() => api.patient(patientId).then((r) => r.patient).catch(() => null), [patientId]);
  const patientName = fetched?.name || cached?.name || 'this patient';

  const [phase, setPhase] = useState<Phase>('idle');
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState('');
  const [failedId, setFailedId] = useState('');
  const [micProblem, setMicProblem] = useState('');
  const [typed, setTyped] = useState('');
  const [typing, setTyping] = useState(false);
  const [typedError, setTypedError] = useState('');

  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<number | null>(null);

  const micSupported = Boolean(navigator.mediaDevices?.getUserMedia) && typeof MediaRecorder !== 'undefined';

  useEffect(() => () => {
    if (timer.current) window.clearInterval(timer.current);
    stream.current?.getTracks().forEach((t) => t.stop());
  }, []);

  /** Save on the phone first. Only then try to send. */
  async function keepAndSend(blob: Blob) {
    const rec = await addRecording({ id: newId(), patientId, patientName, blob, sample: isSampleMode() });
    setFailedId(rec.id);
    if (!navigator.onLine) { setPhase('saved-offline'); return; }
    setPhase('sending');
    setError('');
    try {
      const visit = await upload(rec.id);
      go(`visit/${visit.id}`);
    } catch (err) {
      const e = err instanceof ApiError ? err : null;
      if (e?.code === 'network' && !navigator.onLine) { setPhase('saved-offline'); return; }
      setError(e?.message || 'The upload did not work.');
      setPhase('failed');
    }
  }

  async function start() {
    setError('');
    setMicProblem('');
    try {
      const media = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = media;
      const mime = pickMime();
      const rec = new MediaRecorder(media, mime ? { mimeType: mime } : undefined);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      rec.onstop = () => {
        media.getTracks().forEach((t) => t.stop());
        if (timer.current) window.clearInterval(timer.current);
        const blob = new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' });
        if (blob.size === 0) { setMicProblem('Nothing was recorded. Try again.'); setPhase('idle'); return; }
        void keepAndSend(blob);
      };
      rec.start(1000);
      recorder.current = rec;
      setSeconds(0);
      setPhase('recording');
      timer.current = window.setInterval(() => {
        setSeconds((s) => {
          if (s + 1 >= MAX_SECONDS) recorder.current?.stop();
          return s + 1;
        });
      }, 1000);
    } catch {
      setMicProblem('The microphone could not be used. Allow microphone access in the browser, or use the other options below.');
      setPhase('idle');
    }
  }

  const stop = () => { if (recorder.current && recorder.current.state !== 'inactive') recorder.current.stop(); };

  async function fromFile(file: File | undefined) {
    if (!file) return;
    setMicProblem('');
    try {
      // Phone recorders save in many formats; the AI accepts only a few. Standardise first.
      await keepAndSend(await toWav(file));
    } catch {
      setMicProblem('This browser could not read that recording. Record again in the recorder app, or type what was said below.');
    }
  }

  async function sendTyped() {
    setTypedError('');
    setTyping(true);
    try {
      const { visit } = await api.typedRecording(patientId, newId(), typed);
      go(`visit/${visit.id}`);
    } catch (err) {
      setTypedError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setTyping(false);
    }
  }

  return (
    <>
      <p><a href={`#/patient/${patientId}`}>‹ {patientName}</a></p>
      <h1>Record a ward round</h1>
      <p className="muted">Patient: <strong>{patientName}</strong></p>
      {!online && <Info>You are offline. You can still record. It is saved on this phone and uploads when the internet is back.</Info>}

      {phase === 'idle' && (
        <>
          <section className="recorder">
            <Wave />
            <p className="timer" aria-hidden="true">0:00</p>
            {micSupported ? (
              <button className="rec" type="button" onClick={() => { void start(); }}>Start recording</button>
            ) : (
              <p className="muted">This browser does not allow the microphone on this address (it needs https). Use your phone&rsquo;s own recorder below, or type the round.</p>
            )}
            <p className="muted small">Talk as you normally would, in English or Pidgin.</p>
          </section>
          {micProblem && <ErrorBox message={micProblem} />}
        </>
      )}

      {phase === 'recording' && (
        <section className="recorder live" aria-live="polite">
          <Wave />
          <p className="timer" role="timer">{clock(seconds)}</p>
          <p className="muted small">Recording. Speak normally.</p>
          <button className="rec stop" type="button" onClick={stop}>Stop and save</button>
        </section>
      )}

      {phase === 'sending' && <section className="card"><Loading text="Saved on your phone. Writing it down (this can take a minute)..." /></section>}

      {phase === 'saved-offline' && (
        <section className="card">
          <p><strong>Saved on this phone.</strong> It will upload by itself when the internet returns. You will find it under &ldquo;Waiting to upload&rdquo;.</p>
          <a className="btn" href={`#/patient/${patientId}`}>Back to patient</a>
        </section>
      )}

      {phase === 'failed' && (
        <section className="card">
          <ErrorBox message={error} onRetry={() => {
            setPhase('sending'); setError('');
            upload(failedId).then((v) => go(`visit/${v.id}`)).catch((err: unknown) => {
              setError(err instanceof Error ? err.message : 'The upload did not work.'); setPhase('failed');
            });
          }} retryLabel="Retry upload" />
          <p className="muted">Your recording is safe on this phone. It is listed under &ldquo;Waiting to upload&rdquo; and will keep retrying.</p>
          <a className="btn small ghost" href={`#/patient/${patientId}`}>Back to patient</a>
        </section>
      )}

      {phase === 'idle' && (
        <>
          <section className="card">
            <h2>No microphone? Two other ways</h2>
            <div className="field">
              <label htmlFor="file">Record with your phone&rsquo;s own recorder</label>
              <input id="file" type="file" accept="audio/*" capture onChange={(e) => { void fromFile(e.target.files?.[0]); e.target.value = ''; }} />
            </div>
            {sample && (
              <button className="btn ghost" type="button" onClick={() => { void keepAndSend(new Blob(['sample'], { type: 'audio/webm' })); }}>
                Use a sample ward round (no microphone needed)
              </button>
            )}
          </section>
          <section className="card">
            <h2>Or type what was said</h2>
            <div className="field">
              <label htmlFor="typed" className="sr">What was said</label>
              <textarea id="typed" rows={5} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="For example: the patient dey cough for two days, temperature thirty eight..." />
            </div>
            {typedError && <ErrorBox message={typedError} onRetry={() => { void sendTyped(); }} />}
            <button className="btn" type="button" disabled={typing || !typed.trim() || !online} onClick={() => { void sendTyped(); }}>
              {typing ? 'Working...' : 'Make a note from this text'}
            </button>
            {!online && <p className="muted">Typing needs the internet.</p>}
          </section>
        </>
      )}
    </>
  );
}
