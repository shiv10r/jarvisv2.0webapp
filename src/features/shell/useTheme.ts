import { useCallback, useEffect, useState } from 'react'

export type ThemeChoice = 'system' | 'light' | 'dark'
const KEY = 'jarvis.theme'
const QUERY = '(prefers-color-scheme: dark)'

// Storage can throw (private windows, blocked site data): every access is guarded and the app still works without it.
function readChoice(): ThemeChoice {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'light' || v === 'dark' || v === 'system' ? v : 'system'
  } catch { return 'system' }
}
function writeChoice(v: ThemeChoice) {
  try { localStorage.setItem(KEY, v) } catch { /* not persisted, still applied */ }
}
function systemTheme(): 'light' | 'dark' {
  return typeof window !== 'undefined' && window.matchMedia?.(QUERY).matches ? 'dark' : 'light'
}

/** Theme hook: follows the system by default, allows an override, and sets data-theme (light or dark only) on the root element. */
export function useTheme() {
  const [choice, setChoiceState] = useState<ThemeChoice>(readChoice)
  const [system, setSystem] = useState<'light' | 'dark'>(systemTheme)

  useEffect(() => {
    const mq = window.matchMedia?.(QUERY)
    if (!mq) return
    const onChange = () => setSystem(mq.matches ? 'dark' : 'light')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const resolved: 'light' | 'dark' = choice === 'system' ? system : choice
  useEffect(() => { document.documentElement.dataset.theme = resolved }, [resolved])

  const setChoice = useCallback((v: ThemeChoice) => { setChoiceState(v); writeChoice(v) }, [])
  return { choice, resolved, setChoice }
}
