// The upload queue. Recordings wait here until the server has confirmed them.
import { api, ApiError } from './api';
import { deleteRecording, getRecording, listRecordings, saveRecording, type PendingRecording } from './offline';
import type { Visit } from './types';

type Listener = () => void;
const listeners = new Set<Listener>();
const notify = () => listeners.forEach((l) => l());
export const subscribe = (l: Listener) => { listeners.add(l); return () => { listeners.delete(l); }; };

let running = false;

/** Saves a new recording on the phone first, then returns it. */
export async function addRecording(rec: Omit<PendingRecording, 'status' | 'attempts' | 'createdAt'>): Promise<PendingRecording> {
  const full: PendingRecording = { ...rec, status: 'pending', attempts: 0, createdAt: Date.now() };
  await saveRecording(full);
  notify();
  return full;
}

/** Tries to send one recording. Returns the visit, or throws the reason it did not work. */
export async function upload(id: string): Promise<Visit> {
  const rec = await getRecording(id);
  if (!rec) throw new ApiError('That recording is no longer on this phone.', 0, 'gone', false);
  await saveRecording({ ...rec, status: 'uploading', attempts: rec.attempts + 1 });
  notify();
  try {
    const { visit } = await api.uploadRecording(rec.patientId, rec.blob, rec.id, rec.sample);
    await deleteRecording(rec.id); // only now: the server has the transcript
    notify();
    return visit;
  } catch (err) {
    const e = err instanceof ApiError ? err : new ApiError('Upload failed.', 0, 'error', true);
    // Keep the audio either way. A retryable problem stays "pending"; anything else needs a look.
    await saveRecording({ ...rec, status: e.retryable ? 'pending' : 'failed', attempts: rec.attempts + 1, lastError: e.message });
    notify();
    throw e;
  }
}

/** Sends everything waiting, one at a time. Safe to call often. */
export async function processQueue(): Promise<void> {
  if (running || !navigator.onLine) return;
  running = true;
  try {
    for (const rec of await listRecordings()) {
      if (rec.status === 'failed') continue; // waits for the doctor
      try { await upload(rec.id); } catch (e) {
        if (e instanceof ApiError && e.code === 'network') break; // still offline: stop and wait
      }
    }
  } finally {
    running = false;
  }
}

export async function retry(id: string): Promise<void> {
  const rec = await getRecording(id);
  if (rec) await saveRecording({ ...rec, status: 'pending' });
  notify();
  await processQueue();
}

export async function discard(id: string): Promise<void> {
  await deleteRecording(id);
  notify();
}

export function startAutoSync() {
  const go = () => { void processQueue(); };
  window.addEventListener('online', go);
  const timer = window.setInterval(go, 20000);
  go();
  return () => { window.removeEventListener('online', go); window.clearInterval(timer); };
}
