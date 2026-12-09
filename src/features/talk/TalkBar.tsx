import { useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent } from 'react'
import styles from './TalkBar.module.css'

export type TalkBarProps = {
  /** True while the microphone is listening. */
  talking: boolean
  /** False where the browser can neither recognise nor record speech: the talk button then says so and the typed box still works. */
  canTalk: boolean
  /** A run is in progress (a Stop button appears). */
  running: boolean
  busy: boolean
  onTalkStart: () => void
  onTalkEnd: () => void
  onSend: (text: string) => void
  onStop: () => void
}

const HOLD_MS = 350 // a press shorter than this is a tap: it keeps listening until the next tap

/**
 * The bottom bar: one big "Hold to talk" button and a typed box for when talking is not possible or wanted.
 * Hold the button (or hold Space on it) and let go to send. A quick tap works too: it keeps listening, and the next tap ends it.
 * The microphone starts only from a press, never by itself.
 */
export function TalkBar({ talking, canTalk, running, busy, onTalkStart, onTalkEnd, onSend, onStop }: TalkBarProps) {
  const [text, setText] = useState('')
  const pressedAt = useRef(0)
  const endedOnPress = useRef(false)

  const press = () => {
    if (talking) { endedOnPress.current = true; onTalkEnd(); return } // a tap while listening ends it
    endedOnPress.current = false
    pressedAt.current = Date.now()
    onTalkStart()
  }
  const release = () => {
    if (endedOnPress.current) { endedOnPress.current = false; return }
    if (talking && Date.now() - pressedAt.current >= HOLD_MS) onTalkEnd() // a long press ends on release
  }
  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || e.isPrimary === false) return // a right-click or a second finger never starts the microphone
    e.preventDefault()
    try { e.currentTarget.setPointerCapture?.(e.pointerId) } catch { /* not supported: release still fires on the button */ }
    press()
  }
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => { if (e.key === ' ' && !e.repeat) { e.preventDefault(); press() } }
  const onKeyUp = (e: KeyboardEvent<HTMLButtonElement>) => { if (e.key === ' ') { e.preventDefault(); release() } }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const t = text.trim()
    if (!t || busy || running) return
    onSend(t)
    setText('')
  }

  return (
    <div className={styles.bar}>
      <form className={styles.type} onSubmit={submit}>
        <input name="prompt" value={text} onChange={(e) => setText(e.target.value)} placeholder="Or type a request" aria-label="Your request" autoComplete="off" />
        <button type="submit" className={styles.send} disabled={busy || running || text.trim() === ''}>Send</button>
        {running && <button type="button" className={styles.stop} data-role="stop" onClick={onStop}>Stop</button>}
      </form>
      {canTalk ? (
        <button
          type="button"
          className={styles.talk}
          data-role="mic"
          data-talking={talking}
          aria-pressed={talking}
          aria-label={talking ? 'Stop listening' : 'Hold to talk'}
          onPointerDown={onPointerDown}
          onPointerUp={release}
          onPointerCancel={() => { endedOnPress.current = false }} // the browser took the pointer (a permission prompt, a system gesture): that is not the person letting go
          onKeyDown={onKeyDown}
          onKeyUp={onKeyUp}
          onClick={(e) => { if (e.detail === 0) press() }} // keyboard Enter on the button (no pointer): toggles, so it ends listening too
        >
          {talking ? 'Listening... tap to send' : 'Hold to talk'}
        </button>
      ) : (
        <p className={styles.note}>Talking is not available in this browser. Type your request above.</p>
      )}
    </div>
  )
}
