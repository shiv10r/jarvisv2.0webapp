export type Clock = () => number

export type AudioSink = {
  play: (text: string) => Promise<void> | void
  stop: () => void
}

export type AudioPlayer = {
  play: (text: string) => Promise<void>
  stop: () => void
  stoppedAt: () => number | null
  isPlaying: () => boolean
}

export function createAudioPlayer({ clock, sink }: { clock: Clock; sink: AudioSink }): AudioPlayer {
  let stoppedAt: number | null = null
  let playing = false

  return {
    async play(text: string) {
      if (stoppedAt !== null) return
      playing = true
      try {
        await sink.play(text)
      } finally {
        playing = false
      }
    },
    stop() {
      if (stoppedAt === null) stoppedAt = clock()
      playing = false
      sink.stop()
    },
    stoppedAt() {
      return stoppedAt
    },
    isPlaying() {
      return playing
    },
  }
}
