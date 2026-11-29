import { describe, expect, it } from 'vitest'
import { initialRunState, reduceRun, type RunEvent } from './runState'

const ev = (seq: number, type: string, data: Record<string, unknown> = {}): RunEvent => ({ seq, type, data })
const play = (events: RunEvent[]) => events.reduce(reduceRun, initialRunState)

describe('reduceRun', () => {
  it('starts idle and empty', () => {
    expect(initialRunState.status).toBe('idle')
    expect(initialRunState.tools).toEqual([])
    expect(initialRunState.final).toBeNull()
  })

  it('a plain answer: running, streamed words, final, succeeded', () => {
    const s = play([
      ev(1, 'run.status', { status: 'running' }),
      ev(2, 'voice.state', { state: 'thinking' }),
      ev(3, 'reply.delta', { text: 'Hello ' }),
      ev(4, 'reply.delta', { text: 'there' }),
      ev(5, 'reply.final', { markdown: 'Hello there', spoken: 'Hello there' }),
      ev(6, 'voice.state', { state: 'idle' }),
      ev(7, 'run.status', { status: 'succeeded' }),
    ])
    expect(s.status).toBe('succeeded')
    expect(s.final).toBe('Hello there')
    expect(s.spoken).toBe('Hello there')
    expect(s.voice).toBe('idle')
    expect(s.lastSeq).toBe(7)
  })

  it('shows the streamed words as the caption before the final arrives', () => {
    const s = play([ev(1, 'run.status', { status: 'running' }), ev(2, 'reply.delta', { text: 'Partial ' }), ev(3, 'reply.delta', { text: 'text' })])
    expect(s.caption).toBe('Partial text')
    expect(s.final).toBeNull()
  })

  it('tracks a tool through running to done, and a failed one', () => {
    const s = play([
      ev(1, 'tool.call', { callId: 'c1', phase: 'started', tool: 'fs.list', tier: 'T0' }),
      ev(2, 'tool.call', { callId: 'c1', phase: 'finished', tool: 'fs.list', ok: true, resultSummary: 'README.md' }),
      ev(3, 'tool.call', { callId: 'c2', phase: 'started', tool: 'fs.read', tier: 'T0' }),
      ev(4, 'tool.call', { callId: 'c2', phase: 'finished', tool: 'fs.read', ok: false, resultSummary: 'path_secret' }),
    ])
    expect(s.tools.map((t) => [t.callId, t.phase])).toEqual([['c1', 'done'], ['c2', 'failed']])
    expect(s.tools[0].summary).toBe('README.md')
  })

  it('a denied tool call is shown as denied with its reason', () => {
    const s = play([ev(1, 'tool.call', { callId: 'c1', phase: 'denied', tool: 'fs.delete', decision: { outcome: 'deny', rule: 'not approved' } })])
    expect(s.tools[0]).toMatchObject({ phase: 'denied', summary: 'not approved' })
  })

  it('an approval request appears, then clears when resolved', () => {
    const asked = play([ev(1, 'approval.requested', { approvalId: 'apr_1', nonce: 'n1', title: 'Allow shell.run?', spoken: 'Allow it?', preview: { tool: 'shell.run' } }), ev(2, 'voice.state', { state: 'needs_confirm' })])
    expect(asked.approval).toMatchObject({ approvalId: 'apr_1', nonce: 'n1', title: 'Allow shell.run?' })
    expect(asked.voice).toBe('needs_confirm')
    const done = reduceRun(asked, ev(3, 'approval.resolved', { approvalId: 'apr_1', status: 'approved' }))
    expect(done.approval).toBeNull()
  })

  it('the approval keeps the tool arguments so the person can see what they approve', () => {
    const s = play([ev(1, 'approval.requested', { approvalId: 'a', nonce: 'n', title: 't', spoken: 's', preview: { tool: 'fs.write', args: '{"path":"a.txt","content":"hi"}' } })])
    expect(s.approval?.tool).toBe('fs.write')
    expect(s.approval?.args).toContain('a.txt')
  })

  it('an approval.resolved for a different approval does not clear the pending one', () => {
    const s = play([ev(1, 'approval.requested', { approvalId: 'apr_1', nonce: 'n', title: 't', spoken: 's' }), ev(2, 'approval.resolved', { approvalId: 'apr_OTHER', status: 'denied' })])
    expect(s.approval?.approvalId).toBe('apr_1')
  })

  it('failed run keeps the error code', () => {
    const s = play([ev(1, 'error', { code: 'provider_unavailable', message: 'down' }), ev(2, 'run.status', { status: 'failed', reason: 'provider_unavailable' })])
    expect(s.status).toBe('failed')
    expect(s.error).toBe('provider_unavailable')
  })

  it('duplicate and out-of-order events are ignored; the input state is never changed', () => {
    const first = reduceRun(initialRunState, ev(1, 'reply.delta', { text: 'A' }))
    const again = reduceRun(first, ev(1, 'reply.delta', { text: 'A' }))
    expect(again.caption).toBe('A')
    const older = reduceRun(first, ev(0, 'reply.delta', { text: 'X' }))
    expect(older.caption).toBe('A')
    expect(initialRunState.caption).toBe('')
  })

  it('unknown event types and odd payloads change nothing but the sequence', () => {
    const s = play([ev(1, 'something.new', { a: 1 }), ev(2, 'reply.delta', { text: 42 as unknown as string }), ev(3, 'tool.call', {})])
    expect(s.caption).toBe('')
    expect(s.tools).toEqual([])
    expect(s.lastSeq).toBe(3)
  })
})
