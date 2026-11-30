// App only wires things up (CLAUDE.md rule 9). Features live in src/features, logic in src/lib.
import { useState } from 'react'
import { LoginPanel } from '../features/auth/LoginPanel'
import { getToken, resetConversation, setToken } from '../lib/auth/session'
import { HistoryView } from '../features/history/HistoryView'
import { SettingsView } from '../features/settings/SettingsView'
import { RunView } from '../features/run/RunView'
import { WakeBanner } from '../features/run/WakeBanner'
import { NeedsOkBanner } from '../features/shell/NeedsOkBanner'
import { AppHeader } from '../features/shell/AppHeader'
import { ModePills } from '../features/shell/ModePills'
import { useTheme } from '../features/shell/useTheme'
import { createRun } from '../lib/api/client'
import { connectHub } from '../lib/realtime/hubClient'
import { authHeaders } from '../lib/auth/session'
import { createAudioPlayer } from '../lib/voice/audioPlayer'
import { browserEngine, canListen, listen, setSpeechEngine, speak, stopListening, stopSpeaking } from '../lib/voice/browserSpeech'
import { createServerSpeechEngine } from '../lib/voice/serverSpeech'
import { canRecord, recordAndTranscribe } from '../lib/voice/recorder'
import type { Mode } from '../features/shell/modeStore'

const API_URL: string = (import.meta as unknown as { env: Record<string, string | undefined> }).env.VITE_API_URL ?? 'http://localhost:5080'

// Replies are spoken by the server's natural voice (Groq or ElevenLabs) when it has one; the browser's own voice speaks otherwise.
if (typeof Audio !== 'undefined') setSpeechEngine(createServerSpeechEngine({ baseUrl: API_URL, player: createAudioPlayer(), fallback: browserEngine, headers: () => authHeaders() }))

// Talking: the browser's own recognition where it has one (hold, let go, it stops); otherwise record and upload (the next call stops it).
const speechListen = canListen() ? listen : canRecord() ? () => recordAndTranscribe(API_URL) : undefined
const speechStop = canListen() ? stopListening : canRecord() ? () => { void recordAndTranscribe(API_URL) } : undefined

export function App() {
  const theme = useTheme()
  const [mode, setMode] = useState<Mode>('ask')
  const [token, setTokenState] = useState(getToken)
  const changeToken = (t: string) => { setToken(t); setTokenState(t) }
  const [page, setPage] = useState<'talk' | 'history' | 'settings'>('talk')
  const [chat, setChat] = useState(0)
  const [needsOk, setNeedsOk] = useState(false)
  const newChat = () => { resetConversation(); stopSpeaking(); setChat((n) => n + 1) } // a new key remounts the run screen, clearing it
  return (
    <main>
      <AppHeader
        resolvedTheme={theme.resolved}
        onToggleTheme={() => theme.setChoice(theme.resolved === 'dark' ? 'light' : 'dark')}
        onNewChat={newChat}
        nav={<ModePills allowedModes={['ask']} current={mode} onSelect={setMode} onRequestUpgrade={setMode} />}
      >
        <LoginPanel token={token} onChange={changeToken} />
        <button type="button" onClick={() => setPage(page === 'history' ? 'talk' : 'history')}>{page === 'history' ? 'Back to talk' : 'History'}</button>
        <button type="button" onClick={() => setPage(page === 'settings' ? 'talk' : 'settings')}>{page === 'settings' ? 'Back to talk' : 'Settings'}</button>
      </AppHeader>
      <WakeBanner baseUrl={API_URL} />
      <NeedsOkBanner show={needsOk && page !== 'talk'} onGo={() => setPage('talk')} />
      {page === 'settings' && <SettingsView baseUrl={API_URL} />}
      {page === 'history' && <HistoryView baseUrl={API_URL} />}
      <div hidden={page !== 'talk'}><RunView
        key={chat}
        onNeedsOk={setNeedsOk}
        baseUrl={API_URL}
        createRun={createRun}
        connect={connectHub}
        speak={speak}
        listen={speechListen}
        stopListening={speechStop}
      /></div>
    </main>
  )
}
