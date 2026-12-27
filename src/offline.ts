// Recordings are saved on the phone (IndexedDB) BEFORE anything is sent, and only
// removed after the server has confirmed it has them. A failed call never loses audio.
export interface PendingRecording {
  id: string;            // also the recording id the server uses to recognise a repeat
  patientId: string;
  patientName: string;
  blob: Blob;
  sample: boolean;       // was sample mode on when it was recorded
  createdAt: number;
  status: 'pending' | 'uploading' | 'failed';
  attempts: number;
  lastError?: string;
}

const DB_NAME = 'medscribe-prototype';
const STORE = 'recordings';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE, { keyPath: 'id' }); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => { db.close(); resolve(req.result); };
    tx.onerror = () => { db.close(); reject(tx.error); };
    tx.onabort = () => { db.close(); reject(tx.error); };
  });
}

export const saveRecording = (r: PendingRecording) => run('readwrite', (s) => s.put(r));
export const deleteRecording = (id: string) => run('readwrite', (s) => s.delete(id));
export const getRecording = (id: string) => run<PendingRecording | undefined>('readonly', (s) => s.get(id));
export async function listRecordings(): Promise<PendingRecording[]> {
  const all = await run<PendingRecording[]>('readonly', (s) => s.getAll());
  return all.sort((a, b) => a.createdAt - b.createdAt);
}
