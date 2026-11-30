import test from "node:test";
import assert from "node:assert/strict";
import { debounce } from "./debounce.ts";
import type { DebounceScheduler } from "./debounce.ts";

function fakeScheduler() {
  let nextId = 1;
  const timers = new Map<number, () => void>();
  const scheduler: DebounceScheduler = {
    setTimeout: (callback: () => void) => {
      const id = nextId++;
      timers.set(id, callback);
      return id;
    },
    clearTimeout: (id: unknown) => {
      timers.delete(id as number);
    },
  };
  const fire = () => {
    const callbacks = [...timers.values()];
    timers.clear();
    callbacks.forEach((callback) => callback());
  };
  return { scheduler, fire, size: () => timers.size };
}

test("a single call fires once", () => {
  const fake = fakeScheduler();
  let calls = 0;
  const run = debounce(() => calls++, 10, fake.scheduler);
  run();
  assert.equal(fake.size(), 1);
  fake.fire();
  assert.equal(calls, 1);
});

test("rapid calls collapse into one", () => {
  const fake = fakeScheduler();
  let calls = 0;
  const run = debounce(() => calls++, 10, fake.scheduler);
  run();
  run();
  run();
  assert.equal(fake.size(), 1);
  fake.fire();
  assert.equal(calls, 1);
});

test("cancel prevents the call", () => {
  const fake = fakeScheduler();
  let calls = 0;
  const run = debounce(() => calls++, 10, fake.scheduler);
  run();
  run.cancel();
  assert.equal(fake.size(), 0);
  fake.fire();
  assert.equal(calls, 0);
});

test("zero wait schedules immediately", () => {
  const fake = fakeScheduler();
  let calls = 0;
  const run = debounce(() => calls++, -5, fake.scheduler);
  run();
  fake.fire();
  assert.equal(calls, 1);
});
