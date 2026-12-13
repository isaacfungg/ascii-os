interface ProgressStorage {
  read: (key: string) => string | null;
  write: (key: string, value: string) => void;
  exclusive: (key: string, commit: () => void) => Promise<void>;
}

const browserStorage: ProgressStorage = {
  read: (key) => localStorage.getItem(key),
  write: (key, value) => localStorage.setItem(key, value),
  async exclusive(key, commit) {
    if (navigator.locks) await navigator.locks.request(key, commit);
    else commit();
  }
};

// Persist actions against the latest v1 snapshot, never a React render's stale copy.
// Without Web Locks the synchronous read/update/write still handles delayed events.
export function createProgressStorage<T>(
  key: string,
  decode: (raw: string | null) => T,
  storage = browserStorage
) {
  function read() {
    try {
      return storage.read(key);
    } catch {
      return undefined;
    }
  }

  let raw = read();
  let snapshot = decode(raw ?? null);
  const listeners = new Set<() => void>();
  const publish = (next: T) => {
    if (next === snapshot) return;
    snapshot = next;
    for (const notify of listeners) notify();
  };

  const refresh = () => {
    const latest = read();
    if (latest === undefined || latest === raw) return;
    raw = latest;
    publish(decode(latest));
  };

  const update = async (change: (previous: T) => T) => {
    let started = false;
    try {
      await storage.exclusive(key, () => {
        started = true;
        const latest = read();
        const base = latest !== undefined && latest !== raw ? decode(latest) : snapshot;
        const next = change(base);
        if (latest !== undefined) {
          raw = latest;
          const value = JSON.stringify(next);
          if (value !== latest) {
            try {
              storage.write(key, value);
              raw = value;
            } catch {
              // Keep this session playable and retry on the next action.
            }
          }
        }
        publish(next);
      });
    } catch (error) {
      if (started) throw error;
      // Access to the lock manager was denied. Never replay an applied action.
      publish(change(snapshot));
    }
  };

  return {
    update,
    refresh,
    getSnapshot: () => snapshot,
    subscribe(notify: () => void) {
      const sync = (event: StorageEvent) => {
        if (event.key === key || event.key === null) refresh();
      };
      listeners.add(notify);
      window.addEventListener("storage", sync);
      document.addEventListener("visibilitychange", refresh);
      refresh();
      return () => {
        listeners.delete(notify);
        window.removeEventListener("storage", sync);
        document.removeEventListener("visibilitychange", refresh);
      };
    }
  };
}
