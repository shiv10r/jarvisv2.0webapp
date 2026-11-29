export type RunState = {
  lastSeq: number;
  gaps: number[];
  status: string;
  plan: unknown | null;
  steps: unknown[];
  approvals: unknown[];
  output: unknown[];
  reply: unknown | null;
};

export type RunEvent = { seq: number; type: string; data: unknown };

export const initialRunState: RunState = {
  lastSeq: 0,
  gaps: [],
  status: '',
  plan: null,
  steps: [],
  approvals: [],
  output: [],
  reply: null,
};

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

function idOf(value: unknown): string | null {
  const item = record(value);
  if (!item) {
    return null;
  }
  const id = item.approvalId ?? item.id;
  return typeof id === 'string' ? id : null;
}

function stepOf(data: unknown): Record<string, unknown> | null {
  const item = record(data);
  if (!item) {
    return null;
  }
  const nested = record(item.step);
  if (nested && typeof nested.id === 'string') {
    return nested;
  }
  return typeof item.id === 'string' ? item : null;
}

function replaceById(items: unknown[], value: unknown): unknown[] {
  const id = idOf(value);
  if (id === null) {
    return [...items, value];
  }
  const index = items.findIndex((item) => idOf(item) === id);
  if (index === -1) {
    return [...items, value];
  }
  const next = [...items];
  next[index] = value;
  return next;
}

export function reduceRun(state: RunState, event: RunEvent): RunState {
  if (event.seq <= state.lastSeq) {
    return state;
  }

  const gaps = [...state.gaps];
  for (let seq = state.lastSeq + 1; seq < event.seq; seq += 1) {
    gaps.push(seq);
  }

  const next: RunState = {
    ...state,
    lastSeq: event.seq,
    gaps,
    steps: [...state.steps],
    approvals: [...state.approvals],
    output: [...state.output],
  };
  const data = event.data;

  switch (event.type) {
    case 'run.status': {
      const item = record(data);
      if (item && typeof item.status === 'string') {
        next.status = item.status;
      }
      break;
    }
    case 'plan.proposed':
      next.plan = data;
      break;
    case 'plan.step.updated': {
      const step = stepOf(data);
      if (step) {
        next.steps = replaceById(state.steps, step);
      }
      break;
    }
    case 'approval.requested':
      next.approvals = [...state.approvals, data];
      break;
    case 'approval.resolved':
      next.approvals = replaceById(state.approvals, data);
      break;
    case 'runner.output':
      next.output = [...state.output, data];
      break;
    case 'reply.final':
      next.reply = data;
      break;
    default:
      break;
  }

  return next;
}
