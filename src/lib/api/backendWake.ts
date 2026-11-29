type WakeOptions = {
  fetch: typeof fetch;
  now: () => number;
  sleep: (ms: number) => Promise<void>;
  timeoutMs: number;
  onTick?: (elapsedMs: number) => void;
};

type WakeResult = { ok: boolean; environment?: string; elapsedMs: number };

export async function wakeBackend(opts: WakeOptions): Promise<WakeResult> {
  const started = opts.now();
  const elapsed = () => Math.max(0, opts.now() - started);

  for (;;) {
    opts.onTick?.(elapsed());
    let ok = false;
    let environment: string | undefined;

    try {
      const response = await opts.fetch('/api/v1/health');
      if (response.status === 200) {
        const body = (await response.json()) as { status?: unknown; environment?: unknown } | null;
        if (body && body.status === 'ok') {
          ok = true;
          if (typeof body.environment === 'string') {
            environment = body.environment;
          }
        }
      }
    } catch {
      ok = false;
    }

    if (ok) {
      return { ok: true, environment, elapsedMs: elapsed() };
    }
    if (elapsed() >= opts.timeoutMs) {
      return { ok: false, elapsedMs: elapsed() };
    }
    await opts.sleep(1500);
  }
}
