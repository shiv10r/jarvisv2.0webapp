import { useLayoutEffect, useRef, useState } from 'react'
import styles from './TerminalPanel.module.css'

export type RunnerOutputStream = 'stdout' | 'stderr' | 'system'

export interface RunnerOutput {
  callId: string
  stream: RunnerOutputStream
  chunkIndex: number
  text: string
}

interface TerminalPanelProps {
  chunks: RunnerOutput[]
}

function stripAnsi(text: string): string {
  return text
    .replace(/\u001b\[[0-9;]*[A-Za-z]/g, '')
    .replace(/\u001b[@-Z\\]/g, '')
    .replace(/\u001b_/g, '')
}

function orderChunks(chunks: RunnerOutput[]): RunnerOutput[] {
  const byCall = new Map<string, RunnerOutput[]>()
  for (const chunk of chunks) {
    const group = byCall.get(chunk.callId)
    if (group) group.push(chunk)
    else byCall.set(chunk.callId, [chunk])
  }
  return [...byCall.values()].flatMap((group) =>
    [...group].sort((a, b) => a.chunkIndex - b.chunkIndex),
  )
}

export function TerminalPanel({ chunks }: TerminalPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [follow, setFollow] = useState(true)
  const orderedChunks = orderChunks(chunks)

  useLayoutEffect(() => {
    const element = scrollRef.current
    if (element && follow) {
      element.scrollTop = Math.max(0, element.scrollHeight - element.clientHeight)
    }
  }, [chunks, follow])

  function handleScroll() {
    const element = scrollRef.current
    if (!element) return
    setFollow(element.scrollHeight - element.clientHeight - element.scrollTop <= 1)
  }

  return (
    <section className={styles.panel} aria-label="Terminal output">
      <div
        ref={scrollRef}
        className={styles.scroll}
        role="log"
        tabIndex={0}
        onScroll={handleScroll}
      >
        {orderedChunks.map((chunk, index) => (
          <div
            key={`${chunk.callId}:${chunk.chunkIndex}:${index}`}
            className={`${styles.line} ${styles[chunk.stream]}`}
            data-stream={chunk.stream}
          >
            {stripAnsi(chunk.text)}
          </div>
        ))}
      </div>
    </section>
  )
}
