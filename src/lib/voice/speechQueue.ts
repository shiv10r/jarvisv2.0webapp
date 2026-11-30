import { splitSentences } from './sentences.ts'

/** The one thing a speech engine must do: say a sentence and tell us when it ends (or fails), and stop everything on request. */
export type SpeechEngine = {
  speak(text: string, onEnd: () => void): void
  cancel(): void
  /** Optional: the next sentence is about to be needed, so an engine that fetches audio can start now. */
  preload?(text: string): void
}

export type SpeechQueue = {
  /** Replaces whatever is being said with this text, spoken one sentence at a time. */
  say(text: string): void
  /** Stops now and forgets the rest. Safe to call when nothing is playing. */
  stop(): void
  isSpeaking(): boolean
}

/**
 * A reply is spoken sentence by sentence so the first words start early and a Stop (or a new tap on the mic) cuts it off at once.
 * A stale "ended" callback from a cancelled sentence never starts the next one: each run has its own number.
 */
export function createSpeechQueue(engine: SpeechEngine, onChange: (speaking: boolean) => void = () => {}): SpeechQueue {
  let pending: string[] = []
  let run = 0
  let speaking = false

  const set = (v: boolean) => { if (speaking !== v) { speaking = v; onChange(v) } }

  const next = (myRun: number) => {
    if (myRun !== run) return
    const sentence = pending.shift()
    if (!sentence) { set(false); return }
    set(true)
    engine.speak(sentence, () => next(myRun))
    if (pending[0]) engine.preload?.(pending[0])
  }

  return {
    say(text) {
      run++
      engine.cancel()
      pending = splitSentences(text).filter((s) => s.trim().length > 0)
      next(run)
    },
    stop() {
      run++
      pending = []
      engine.cancel()
      set(false)
    },
    isSpeaking: () => speaking,
  }
}
