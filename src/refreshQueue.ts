// A read that started before a write or realtime event may be stale. Share one
// trailing read between all events arriving while that request is in flight.
export function createRefreshQueue(read: () => Promise<void>) {
  let running: Promise<void> | undefined;
  let trailing: Promise<void> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let active = true;
  function reload(): Promise<void> {
    clearTimeout(timer);
    timer = undefined;
    if (!active) return Promise.resolve();
    if (!running) {
      running = read().finally(() => {
        running = undefined;
      });
      return running;
    }
    return (trailing ??= running.then(() => {
      trailing = undefined;
      return reload();
    }));
  }
  return {
    reload,
    schedule() {
      if (!active || timer !== undefined) return;
      timer = setTimeout(() => {
        timer = undefined;
        void reload();
      }, 120);
    },
    stop() {
      active = false;
      clearTimeout(timer);
    },
  };
}
