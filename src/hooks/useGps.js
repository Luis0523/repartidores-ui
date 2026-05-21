import { useEffect, useRef } from 'react';
import { startWatchingPosition, stopWatchingPosition } from '../services/gps';

export function useGps(onPosition, active) {
  const watchIdRef = useRef(null);

  useEffect(() => {
    if (!active) {
      if (watchIdRef.current !== null) {
        stopWatchingPosition(watchIdRef.current);
        watchIdRef.current = null;
      }
      return;
    }
    const watchId = startWatchingPosition(
      (pos) => {
        if (onPosition) onPosition(pos);
      },
      () => {}
    );
    watchIdRef.current = watchId;
    return () => {
      if (watchIdRef.current !== null) {
        stopWatchingPosition(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [active, onPosition]);
}
