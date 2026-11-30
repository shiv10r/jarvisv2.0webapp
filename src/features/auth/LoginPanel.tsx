import { useState, type FormEvent } from 'react'
import { setDeviceSecret } from '../../lib/auth/session'
import styles from './LoginPanel.module.css'

export type LoginPanelProps = {
  token: string
  onChange: (token: string) => void
}

/** A small panel to enter the owner token (kept in this browser only). Hidden behind a button until needed. */
export function LoginPanel({ token, onChange }: LoginPanelProps) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const signedIn = token.length > 0

  const [secretDraft, setSecretDraft] = useState('')

  const save = (e: FormEvent) => {
    e.preventDefault()
    if (secretDraft.trim()) setDeviceSecret(secretDraft)
    onChange(draft.trim()); setDraft(''); setSecretDraft(''); setOpen(false)
  }

  if (!open) {
    return (
      <button type="button" data-role="login-open" className={styles.link} onClick={() => setOpen(true)}>
        {signedIn ? 'Signed in' : 'Sign in'}
      </button>
    )
  }
  return (
    <form className={styles.panel} onSubmit={save} aria-label="Sign in">
      <label>
        Owner token
        <input data-role="token" type="password" autoComplete="off" value={draft} onChange={(e) => setDraft(e.target.value)} />
      </label>
      <label>
        Device secret (optional)
        <input data-role="device-secret" type="password" autoComplete="off" value={secretDraft} onChange={(e) => setSecretDraft(e.target.value)} />
      </label>
      <button type="submit" data-role="login-save">Save</button>
      {signedIn && <button type="button" data-role="login-clear" onClick={() => { onChange(''); setOpen(false) }}>Sign out</button>}
      <button type="button" onClick={() => setOpen(false)}>Cancel</button>
      <small>The token stays in this browser. It is sent only to your Jarvis API.</small>
    </form>
  )
}
