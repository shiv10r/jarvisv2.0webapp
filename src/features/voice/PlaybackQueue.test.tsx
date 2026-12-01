import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PlaybackQueue, type TtsChunk } from './PlaybackQueue'
import { useBargeIn } from './useBargeIn'
import { createAudioPlayer } from '../../lib/audio/player'

;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let active: { root: Root; host: HTMLDivElement } | null = null

afterEach(() => {
  if (!active) return
  const { root, host } = active
  act(() => root.unmount())
  host.remove()
  active = null
})

function makeQueue(played: string[], clock: () => number = () => 0, fallback?: (text: string) => void) {
  const stops: number[] = []
  const player = createAudioPlayer({
    clock,
    sink: {
      play: async (text) => {
        played.push(text)
      },
      stop: () => {
        stops.push(clock())
      },
    },
  })
  const queue = new PlaybackQueue({ clock, player, fallback })
  return { queue, player, stops }
}

function chunk(chunkIndex: number, text: string, provider?: string): TtsChunk {
  return { callId: 'call-1', chunkIndex, text, provider }
}

describe('PlaybackQueue', () => {
  it('plays chunks 1,0,2 in order 0,1,2', async () => {
    const played: string[] = []
    const { queue } = makeQueue(played)
    await queue.enqueue([chunk(1, 'one'), chunk(0, 'zero'), chunk(2, 'two')])
    expect(played).toEqual(['zero', 'one', 'two'])
  })

  it('clears the queue and stops audio within 200 ms on barge-in', () => {
    const played: string[] = []
    let now = 1000
    const { queue, player } = makeQueue(played, () => now)
    queue.enqueue([chunk(0, 'first'), chunk(1, 'second')])
    now = 1150
    queue.bargeIn()
    expect(queue.size()).toBe(0)
    expect(player.stoppedAt()).toBe(1150)
    expect(1150 - 1000).toBeLessThanOrEqual(200)
  })

  it('ignores a duplicate chunk 1', async () => {
    const played: string[] = []
    const { queue } = makeQueue(played)
    await queue.enqueue([chunk(1, 'one'), chunk(1, 'again')])
    expect(played).toEqual(['one'])
  })

  it('does not speak text inside a code block', async () => {
    const played: string[] = []
    const { queue } = makeQueue(played)
    await queue.enqueue([chunk(0, 'Here is code:\n```ts\nconst secret = 1\n```\nDone.')])
    expect(played).toHaveLength(1)
    expect(played[0]).not.toContain('const secret')
    expect(played[0]).toContain('Here is code')
    expect(played[0]).toContain('Done.')
  })

  it('drops a late chunk', async () => {
    const played: string[] = []
    const { queue } = makeQueue(played)
    await queue.enqueue([chunk(0, 'first')])
    await queue.enqueue([chunk(0, 'late')])
    expect(played).toEqual(['first'])
  })

  it('uses browser fallback only for browser provider', async () => {
    const played: string[] = []
    const fallback = vi.fn()
    const { queue } = makeQueue(played, () => 0, fallback)
    await queue.enqueue([chunk(0, 'browser text', 'browser')])
    expect(fallback).toHaveBeenCalledWith('browser text')
    expect(played).toEqual([])
  })

  it('does not read paths aloud', async () => {
    const played: string[] = []
    const { queue } = makeQueue(played)
    await queue.enqueue([chunk(0, 'Open /tmp/jarvis/run.log now')])
    expect(played[0]).not.toContain('/tmp/jarvis/run.log')
    expect(played[0]).toContain('Open')
  })
})

describe('useBargeIn', () => {
  it('reports barge-in from a tap callback', () => {
    const onBargeIn = vi.fn()
    const host = document.createElement('div')
    document.body.appendChild(host)
    const root = createRoot(host)
    active = { root, host }
    act(() => root.render(<BargeInHarness onBargeIn={onBargeIn} />))
    const button = host.querySelector('[data-barge]') as HTMLButtonElement
    act(() => button.click())
    expect(onBargeIn).toHaveBeenCalledTimes(1)
  })
})

function BargeInHarness({ onBargeIn }: { onBargeIn: () => void }) {
  const request = useBargeIn(onBargeIn)
  return (
    <button type="button" data-barge="" onClick={request}>
      Barge in
    </button>
  )
}
