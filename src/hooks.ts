import { useCallback, useEffect, useState } from 'react';
import { listRecordings, type PendingRecording } from './offline';
import { subscribe } from './sync';
import { isSampleMode } from './storage';

export function useOnline(): boolean {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  return online;
}

export function useSampleMode(): boolean {
  const [on, setOn] = useState(isSampleMode());
  useEffect(() => {
    const h = () => setOn(isSampleMode());
    window.addEventListener('medscribe:settings', h);
    return () => window.removeEventListener('medscribe:settings', h);
  }, []);
  return on;
}

/** The recordings still waiting on this phone. */
export function usePending(): PendingRecording[] {
  const [list, setList] = useState<PendingRecording[]>([]);
  const refresh = useCallback(() => { listRecordings().then(setList).catch(() => setList([])); }, []);
  useEffect(() => { refresh(); return subscribe(refresh); }, [refresh]);
  return list;
}

export function useRoute(): string[] {
  const read = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [parts, setParts] = useState(read);
  useEffect(() => {
    const h = () => setParts(read());
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);
  return parts;
}

export const go = (path: string) => { location.hash = `/${path}`; };

/** Runs an async load and keeps loading / error / retry state for the screen. */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    setLoading(true);
    setError(null);
    fn().then((d) => { if (live) { setData(d); setLoading(false); } })
      .catch((e: unknown) => { if (live) { setError(e instanceof Error ? e.message : 'Something went wrong.'); setLoading(false); } });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { data, setData, error, loading, retry: () => setTick((t) => t + 1) };
}
