// Every call to the backend goes through here: sign-in header, sample-mode header,
// and errors turned into plain messages the screens can show with a Retry button.
import type { GlossaryTerm, Patient, Soap, User, Visit, VisitSummary } from './types';
import { getToken, isSampleMode, clearAuth } from './storage';

export class ApiError extends Error {
  status: number;
  code: string;
  retryable: boolean;
  constructor(message: string, status: number, code: string, retryable: boolean) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryable = retryable;
  }
}

async function request<T>(method: string, path: string, opts: { body?: unknown; raw?: Blob; headers?: Record<string, string> } = {}): Promise<T> {
  const headers: Record<string, string> = { ...opts.headers };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let body: BodyInit | undefined;
  if (opts.raw) body = opts.raw;
  else if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.body);
  }
  let res: Response;
  try {
    res = await fetch(`/api${path}`, { method, headers, body });
  } catch {
    // No connection, or the server is not running.
    throw new ApiError('Cannot reach the server. Check your internet connection and try again.', 0, 'network', true);
  }
  if (res.status === 204) return undefined as T;
  let data: { error?: string; code?: string; retryable?: boolean } & Record<string, unknown> = {};
  try { data = await res.json(); } catch { /* not JSON */ }
  if (!res.ok) {
    if (res.status === 401 && token && path !== '/auth/login') {
      clearAuth();
      window.dispatchEvent(new Event('medscribe:signed-out'));
    }
    const retryable = data.retryable ?? (res.status === 408 || res.status === 429 || res.status >= 500);
    throw new ApiError(data.error || `Something went wrong (${res.status}).`, res.status, data.code || 'error', retryable);
  }
  return data as T;
}

export const api = {
  signup: (name: string, email: string, password: string) =>
    request<{ token: string; user: User }>('POST', '/auth/signup', { body: { name, email, password } }),
  login: (email: string, password: string) =>
    request<{ token: string; user: User }>('POST', '/auth/login', { body: { email, password } }),
  me: () => request<{ user: User }>('GET', '/auth/me'),

  patients: (q = '') => request<{ patients: Patient[] }>('GET', `/patients?q=${encodeURIComponent(q)}`),
  addPatient: (p: { name: string; age?: string; sex?: string; ward?: string; bed?: string }) =>
    request<{ patient: Patient }>('POST', '/patients', { body: p }),
  patient: (id: string) => request<{ patient: Patient; visits: VisitSummary[] }>('GET', `/patients/${id}`),

  uploadRecording: (patientId: string, blob: Blob, recordingId: string, sample: boolean) =>
    request<{ visit: Visit; repeated?: boolean }>('POST', `/patients/${patientId}/recordings`, {
      raw: blob,
      headers: { 'Content-Type': blob.type || 'application/octet-stream', 'X-Recording-Id': recordingId, ...(sample ? { 'X-Sample-Mode': '1' } : {}) },
    }),
  typedRecording: (patientId: string, recordingId: string, transcript: string) =>
    request<{ visit: Visit }>('POST', `/patients/${patientId}/recordings`, { body: { recording_id: recordingId, transcript } }),
  visit: (id: string) => request<{ visit: Visit }>('GET', `/visits/${id}`),
  makeSoap: (id: string, regenerate = false) => request<{ visit: Visit }>('POST', `/visits/${id}/soap`, { body: { regenerate } }),
  saveVisit: (id: string, soap: Soap, approve: boolean) => request<{ visit: Visit }>('PUT', `/visits/${id}`, { body: { soap, approve } }),
  deleteVisit: (id: string) => request<void>('DELETE', `/visits/${id}`),

  glossary: () => request<{ terms: GlossaryTerm[] }>('GET', '/glossary'),
  addTerm: (t: Omit<GlossaryTerm, 'id'>) => request<{ term: GlossaryTerm }>('POST', '/glossary', { body: t }),
  saveTerm: (id: string, t: Omit<GlossaryTerm, 'id'>) => request<{ term: GlossaryTerm }>('PUT', `/glossary/${id}`, { body: t }),
  deleteTerm: (id: string) => request<void>('DELETE', `/glossary/${id}`),
};

export { isSampleMode };
