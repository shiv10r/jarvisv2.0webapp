import type { AudioPlayer } from '../../lib/audio/player'

export type TtsChunk = {
  callId: string
  chunkIndex: number
  text: string
  provider?: string
}

export type PlaybackQueueOptions = {
  clock: () => number
  player: AudioPlayer
  fallback?: (text: string) => void
}

export function speakableText(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/(?:[A-Za-z]:)?[\\/](?:[^\s`]+\/)*[^\s`]+/g, ' ')
    .replace(/^\s*(?:LOG|DEBUG|INFO|WARN|ERROR)\b.*$/gim, ' ')
    .replace(/^\s*[-*>#]+\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export class PlaybackQueue {
  private pending: TtsChunk[] = []
  private lastByCall = new Map<string, number>()
  private generation = 0

  constructor(private options: PlaybackQueueOptions) {}

  enqueue(chunks: TtsChunk[]): Promise<void> {
    const accepted = chunks.filter((chunk) => {
      const last = this.lastByCall.get(chunk.callId)
      return last === undefined || chunk.chunkIndex > last
    })
    this.pending.push(...accepted)
    this.pending.sort((a, b) => a.chunkIndex - b.chunkIndex)
    const generation = ++this.generation
    return this.drain(generation)
  }

  bargeIn(): void {
    this.generation += 1
    this.pending = []
    this.options.player.stop()
  }

  size(): number {
    return this.pending.length
  }

  private async drain(generation: number): Promise<void> {
    while (this.pending.length > 0 && generation === this.generation) {
      const chunk = this.pending.shift() as TtsChunk
      const last = this.lastByCall.get(chunk.callId)
      if (last !== undefined && chunk.chunkIndex <= last) continue
      const text = speakableText(chunk.text)
      if (!text) continue
      if (chunk.provider === 'browser') {
        this.options.fallback?.(text)
      } else {
        await this.options.player.play(text)
      }
      if (generation !== this.generation) break
      this.lastByCall.set(chunk.callId, chunk.chunkIndex)
    }
  }
}
