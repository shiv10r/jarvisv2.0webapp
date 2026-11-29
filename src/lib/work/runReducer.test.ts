import test from 'node:test';
import assert from 'node:assert/strict';
import { reduceRun, initialRunState, type RunState } from './runReducer.ts';

const makeState = (overrides: Partial<RunState> = {}): RunState => ({
  ...initialRunState,
  ...overrides,
});

test('seq 1,2,3 advances lastSeq', () => {
  let state = makeState();
  state = reduceRun(state, { seq: 1, type: 'run.status', data: { status: 'running' } });
  state = reduceRun(state, { seq: 2, type: 'runner.output', data: { text: 'a' } });
  state = reduceRun(state, { seq: 3, type: 'reply.final', data: { text: 'b' } });
  assert.equal(state.lastSeq, 3);
});

test('duplicate seq returns the same state object', () => {
  const first = reduceRun(makeState(), { seq: 2, type: 'runner.output', data: { text: 'a' } });
  const second = reduceRun(first, { seq: 2, type: 'runner.output', data: { text: 'b' } });
  assert.strictEqual(second, first);
});

test('missing seq numbers are recorded in gaps', () => {
  const state = reduceRun(makeState(), { seq: 1, type: 'unknown.event', data: null });
  const next = reduceRun(state, { seq: 4, type: 'unknown.event', data: null });
  assert.deepEqual(next.gaps, [2, 3]);
});

test('unknown type only advances seq', () => {
  const state = makeState({ status: 'running' });
  const next = reduceRun(state, { seq: 1, type: 'unknown.event', data: { ignored: true } });
  assert.equal(next.lastSeq, 1);
  assert.equal(next.status, 'running');
  assert.deepEqual(next.output, []);
  assert.equal(next.reply, null);
});

test('frozen input state is not mutated', () => {
  const state = Object.freeze(
    makeState({ gaps: Object.freeze([]) as number[], output: Object.freeze([]) as unknown[] }),
  );
  assert.doesNotThrow(() => reduceRun(state, { seq: 1, type: 'runner.output', data: 'hi' }));
  assert.equal(state.lastSeq, 0);
});

test('run.status sets status', () => {
  const state = reduceRun(makeState(), {
    seq: 1,
    type: 'run.status',
    data: { status: 'succeeded' },
  });
  assert.equal(state.status, 'succeeded');
});

test('plan.proposed sets plan', () => {
  const plan = { steps: ['one'] };
  const state = reduceRun(makeState(), { seq: 1, type: 'plan.proposed', data: plan });
  assert.deepEqual(state.plan, plan);
});

test('plan.step.updated replaces a step with the same id', () => {
  const start = makeState({
    steps: [{ id: 's1', text: 'old' }, { id: 's2', text: 'keep' }],
  });
  const state = reduceRun(start, {
    seq: 1,
    type: 'plan.step.updated',
    data: { id: 's1', text: 'new' },
  });
  assert.deepEqual(state.steps, [{ id: 's1', text: 'new' }, { id: 's2', text: 'keep' }]);
});

test('plan.step.updated appends an unknown id', () => {
  const start = makeState({ steps: [{ id: 's1', text: 'keep' }] });
  const state = reduceRun(start, {
    seq: 1,
    type: 'plan.step.updated',
    data: { id: 's2', text: 'new' },
  });
  assert.deepEqual(state.steps, [{ id: 's1', text: 'keep' }, { id: 's2', text: 'new' }]);
});

test('approval.requested appends the approval', () => {
  const approval = { approvalId: 'a1', method: 'tap' };
  const state = reduceRun(makeState(), {
    seq: 1,
    type: 'approval.requested',
    data: approval,
  });
  assert.deepEqual(state.approvals, [approval]);
});

test('approval.resolved updates the approval by id', () => {
  const start = makeState({
    approvals: [
      { approvalId: 'a1', status: 'pending' },
      { approvalId: 'a2', status: 'pending' },
    ],
  });
  const state = reduceRun(start, {
    seq: 1,
    type: 'approval.resolved',
    data: { approvalId: 'a1', status: 'approved' },
  });
  assert.deepEqual(state.approvals, [
    { approvalId: 'a1', status: 'approved' },
    { approvalId: 'a2', status: 'pending' },
  ]);
});

test('runner.output appends and reply.final sets reply', () => {
  let state = reduceRun(makeState(), {
    seq: 1,
    type: 'runner.output',
    data: { text: 'working' },
  });
  state = reduceRun(state, { seq: 2, type: 'reply.final', data: { text: 'done' } });
  assert.deepEqual(state.output, [{ text: 'working' }]);
  assert.deepEqual(state.reply, { text: 'done' });
});
