import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../shared/client.js';

export function directoryRefresher(load, publish) {
  let active = true;
  let running = false;
  let queued = false;
  return {
    async refresh() {
      if (!active) return;
      if (running) {
        queued = true;
        return;
      }
      running = true;
      publish({ refreshing: true });
      try {
        do {
          queued = false;
          try {
            const data = await load();
            if (active)
              publish({
                rooms: data.open,
                joined: data.joined,
                directoryError: '',
                loading: false,
              });
          } catch (error) {
            if (active)
              publish({ directoryError: error.message, loading: false });
          }
        } while (active && queued);
      } finally {
        running = false;
        if (active) publish({ refreshing: false });
      }
    },
    stop() {
      active = false;
      queued = false;
    },
  };
}

export function useRoomDirectory() {
  const controller = useRef(null);
  const [state, update] = useState({
    rooms: [],
    joined: [],
    loading: true,
    refreshing: false,
    directoryError: '',
  });
  const refresh = useCallback(() => controller.current?.refresh(), []);
  useEffect(() => {
    const directory = directoryRefresher(
      () => api('/lobby/directory'),
      (patch) => update((previous) => ({ ...previous, ...patch })),
    );
    controller.current = directory;
    directory.refresh();
    function onVisible() {
      if (!document.hidden) directory.refresh();
    }
    document.addEventListener('visibilitychange', onVisible);
    const timer = setInterval(onVisible, 30000);
    return () => {
      directory.stop();
      controller.current = null;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
  return { ...state, refresh };
}
