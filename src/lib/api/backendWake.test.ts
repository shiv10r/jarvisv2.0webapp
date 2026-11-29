import test from 'node:test';
import assert from 'node:assert/strict';
import { wakeBackend } from './backendWake.ts';

function reply(status: number, body: unknown): Response {
  return { status, json: async () => body } as Response;
}

function harness(fetchImpl: (url: string) => Promise<Response>, timeoutMs = 10000, onTick?: (ms: number) => void) {
  let now = 0;
  const calls: string[] = [];
  const fetch: typeof fetch = async (input) => {
    calls.push(String(input));
    return fetchImpl(String(input));
  };
  const opts = {
    fetch,
    now: () => now,
    sleep: async (ms: number) => {
      now += ms;
    },
    timeoutMs,
    onTick,
  };
  return { opts, calls, clock: () => now };
}

test('200 on first poll returns ok with one call', async () => {
  const h = harness(async () => reply(200, { status: 'ok', environment: 'mock' }));
  const result = await wakeBackend(h.opts);
  assert.equal(result.ok, true);
  assert.equal(result.environment, 'mock');
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0], '/api/v1/health');
});

test('fail twice then ok returns ok after three calls', async () => {
  let count = 0;
  const h = harness(async () => {
    count += 1;
    return count < 3 ? reply(503, { status: 'waking' }) : reply(200, { status: 'ok' });
  });
  const result = await wakeBackend(h.opts);
  assert.equal(result.ok, true);
  assert.equal(h.calls.length, 3);
});

test('always fail returns false at the timeout', async () => {
  const h = harness(async () => reply(503, { status: 'waking' }), 3000);
  const result = await wakeBackend(h.opts);
  assert.equal(result.ok, false);
  assert.equal(h.clock(), 3000);
  assert.equal(result.elapsedMs, 3000);
});

test('network errors are treated as failures and never throw', async () => {
  const h = harness(async () => {
    throw new Error('offline');
  }, 0);
  const result = await wakeBackend(h.opts);
  assert.equal(result.ok, false);
  assert.equal(h.calls.length, 1);
});

test('onTick runs once per poll with elapsed time', async () => {
  const ticks: number[] = [];
  let count = 0;
  const h = harness(
    async () => {
      count += 1;
      return count < 3 ? reply(503, {}) : reply(200, { status: 'ok' });
    },
    10000,
    (ms) => ticks.push(ms),
  );
  await wakeBackend(h.opts);
  assert.deepEqual(ticks, [0, 1500, 3000]);
});
