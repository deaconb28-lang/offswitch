import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** Current time, refreshed on each minute boundary and whenever the app returns to the foreground. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const d = new Date();
      setNow(d);
      timer = setTimeout(schedule, 60_000 - (d.getSeconds() * 1000 + d.getMilliseconds()) + 50);
    };
    schedule();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && setNow(new Date()));
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, []);
  return now;
}
