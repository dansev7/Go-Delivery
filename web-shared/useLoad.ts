import { useCallback, useEffect, useRef, useState } from 'react';
import { errorText } from './api';

/** Loads data when `key` changes, and again every `every` milliseconds while the page is visible, or always with `inBackground` */
export function useLoad<T>(load: () => Promise<T>, key: string | number = '', every = 0, inBackground = false) {
  const [state, setState] = useState<{ key: string | number; data?: T; error?: string }>({ key });
  const latest = useRef(load);
  const run = useRef(0);
  useEffect(() => { latest.current = load; });

  const reload = useCallback(async () => {
    const mine = ++run.current; // an answer that arrives after a newer question is dropped
    try {
      const data = await latest.current();
      if (mine === run.current) setState({ key, data });
    } catch (error) {
      if (mine === run.current) setState((old) => ({ key, data: old.key === key ? old.data : undefined, error: errorText(error) }));
    }
  }, [key]);

  useEffect(() => {
    const runs = run;
    void reload();
    const again = () => { if (inBackground || !document.hidden) void reload(); };
    const timer = every ? setInterval(again, every) : undefined;
    if (every) document.addEventListener('visibilitychange', again);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', again); runs.current++; };
  }, [reload, every, inBackground]);

  return { data: state.key === key ? state.data : undefined, error: state.key === key ? state.error : undefined, reload };
}
