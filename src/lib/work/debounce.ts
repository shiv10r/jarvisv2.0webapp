export type DebounceScheduler = {
  setTimeout: (callback: () => void, ms: number) => unknown;
  clearTimeout: (id: unknown) => void;
};

export type Debounced = (() => void) & { cancel: () => void };

export function debounce(fn: () => void, waitMs: number, scheduler?: DebounceScheduler): Debounced {
  const timers = scheduler ?? {
    setTimeout: (callback: () => void, ms: number) => setTimeout(callback, ms),
    clearTimeout: (id: unknown) => clearTimeout(id as ReturnType<typeof setTimeout>),
  };
  const wait = Math.max(0, waitMs);
  let handle: unknown = null;
  let pending = false;
  const wrapped = (() => {
    if (pending) timers.clearTimeout(handle);
    pending = true;
    handle = timers.setTimeout(() => {
      pending = false;
      handle = null;
      fn();
    }, wait);
  }) as Debounced;
  wrapped.cancel = () => {
    if (pending) timers.clearTimeout(handle);
    pending = false;
    handle = null;
  };
  return wrapped;
}
