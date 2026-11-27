import { useEffect } from 'react';

type Sentinel = { release(): Promise<void> };
type WakeLockNav = Navigator & { wakeLock?: { request(type: 'screen'): Promise<Sentinel> } };

/** Med aktivnim treningom naj zaslon ostane prižgan (kjer je podprto). */
export function useWakeLock(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    let lock: Sentinel | null = null;
    let cancelled = false;
    const acquire = async () => {
      try {
        const l = await (navigator as WakeLockNav).wakeLock?.request('screen');
        if (cancelled) void l?.release();
        else lock = l ?? null;
      } catch {
        /* ni dovoljeno ali podprto */
      }
    };
    const onVis = () => document.visibilityState === 'visible' && void acquire();
    void acquire();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVis);
      void lock?.release().catch(() => undefined);
    };
  }, [enabled]);
}
