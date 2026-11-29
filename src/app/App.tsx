// App only wires things up (CLAUDE.md rule 9). Features live in src/features, logic in src/lib.
import { useState } from 'react'
import { LoginPanel } from '../features/auth/LoginPanel'
import { getToken, setToken } from '../lib/auth/session'
import { RunView } from '../features/run/RunView'
import { WakeBanner } from '../features/run/WakeBanner'
import { ModePills } from '../features/shell/ModePills'
import { useTheme } from '../features/shell/useTheme'
import { createRun } from '../lib/api/client'
import { connectHub } from '../lib/realtime/hubClient'
import { canListen, listen, speak } from '../lib/voice/browserSpeech'
import type { Mode } from '../features/shell/modeStore'

const API_URL: string = (import.meta as unknown as { env: Record<string, string | undefined> }).env.VITE_API_URL ?? 'http://localhost:5080'

export function App() {
  const theme = useTheme()
  const [mode, setMode] = useState<Mode>('ask')
  const [token, setTokenState] = useState(getToken)
  const changeToken = (t: string) => { setToken(t); setTokenState(t) }
  return (
    <main>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 16px' }}>
        <strong>Jarvis</strong>
        <LoginPanel token={token} onChange={changeToken} />
        <button type="button" aria-label="Toggle theme" onClick={() => theme.setChoice(theme.resolved === 'dark' ? 'light' : 'dark')}>
          {theme.resolved === 'dark' ? 'Light' : 'Dark'}
        </button>
      </header>
      <WakeBanner baseUrl={API_URL} />
      <ModePills allowedModes={['ask']} current={mode} onSelect={setMode} onRequestUpgrade={setMode} />
      <RunView baseUrl={API_URL} createRun={createRun} connect={connectHub} speak={speak} listen={canListen() ? listen : undefined} />
    </main>
  )
}
