// Small things kept in the browser: who is signed in, sample mode, and the last patient
// list (so a doctor with no signal can still pick a patient and record).
import type { Patient, User } from './types';

const TOKEN = 'medscribe.token';
const USER = 'medscribe.user';
const SAMPLE = 'medscribe.sample';
const PATIENTS = 'medscribe.patients';

function get(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function set(key: string, value: string | null) {
  try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { /* private mode */ }
}

export const getToken = () => get(TOKEN);
export function getUser(): User | null {
  try { return JSON.parse(get(USER) || 'null'); } catch { return null; }
}
export function saveAuth(token: string, user: User) { set(TOKEN, token); set(USER, JSON.stringify(user)); }
export function clearAuth() { set(TOKEN, null); set(USER, null); set(PATIENTS, null); }

export const isSampleMode = () => get(SAMPLE) === '1';
export function setSampleMode(on: boolean) { set(SAMPLE, on ? '1' : null); window.dispatchEvent(new Event('medscribe:settings')); }

export function cachePatients(list: Patient[]) { set(PATIENTS, JSON.stringify(list)); }
export function cachedPatients(): Patient[] {
  try { return JSON.parse(get(PATIENTS) || '[]'); } catch { return []; }
}

/** Remember one patient (new, or just opened) so it is there when the phone has no signal. */
export function cachePatient(p: Patient) {
  const list = cachedPatients().filter((x) => x.id !== p.id);
  cachePatients([p, ...list]);
}
