import type { AudioPlayer } from './serverSpeech.ts'

/** The browser's audio element, one clip at a time. Stopping releases the clip's memory. */
export function createAudioPlayer(): AudioPlayer {
  let current: { audio: HTMLAudioElement; url: string } | null = null

  const release = () => {
    if (!current) return
    const { audio, url } = current
    current = null
    audio.onended = null
    audio.onerror = null
    audio.pause()
    URL.revokeObjectURL(url)
  }

  return {
    play(blob, onEnd, onFail) {
      release()
      const url = URL.createObjectURL(blob)
      const audio = new Audio(url)
      current = { audio, url }
      audio.onended = () => { release(); onEnd() }
      audio.onerror = () => { release(); onFail() }
      audio.play().catch(() => { if (current?.audio === audio) { release(); onFail() } })
    },
    stop: release,
  }
}
