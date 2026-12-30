import { useEffect, useRef } from 'react';
import { BASE_URL, token } from './api';

/**
 * Calls `changed` with the numbers of the orders that changed, moments after it happened. The line carries nothing else: pages ask for
 * the details as usual. When it breaks it is opened again, and pages should still ask now and then on their own.
 */
export function useLive(changed: (orderIds: number[]) => void) {
  const latest = useRef(changed);
  useEffect(() => { latest.current = changed; });
  useEffect(() => {
    const control = new AbortController();
    let pause = 1000;
    let timer: ReturnType<typeof setTimeout>;
    let telling: ReturnType<typeof setTimeout> | undefined;
    const heard = new Set<number>();
    // Several changes at once ask for the page once
    const hear = (id: number) => {
      heard.add(id);
      telling ??= setTimeout(() => { const ids = [...heard]; heard.clear(); telling = undefined; latest.current(ids); }, 300);
    };
    const connect = async () => {
      try {
        const res = await fetch(`${BASE_URL}/live`, { headers: { Authorization: `Bearer ${token.get()}` }, signal: control.signal });
        if (!res.ok || !res.body) throw new Error(String(res.status));
        pause = 1000;
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        let text = '';
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          const parts = (text + value).split('\n\n');
          text = parts.pop()!; // the rest is not complete yet
          for (const part of parts) if (part.startsWith('data: ')) hear((JSON.parse(part.slice(6)) as { order_id: number }).order_id);
        }
      } catch { /* connected again below */ }
      if (control.signal.aborted) return;
      timer = setTimeout(connect, pause);
      pause = Math.min(60000, pause * 2);
    };
    if (token.get()) void connect();
    return () => { control.abort(); clearTimeout(timer); clearTimeout(telling); };
  }, []);
}
