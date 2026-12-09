// App only wires things up (CLAUDE.md rule 9). Features live in src/features, logic in src/lib.
import { useState } from 'react'
import { useReleaseMic } from '../features/talk/useReleaseMic'
import { LoginPanel } from '../features/auth/LoginPanel'
import { getToken, resetConversation, setToken } from '../lib/auth/session'
import { HistoryView } from '../features/history/HistoryView'
import { ProjectView } from '../features/project/ProjectView'
import { SettingsView } from '../features/settings/SettingsView'
import { RunView } from '../features/run/RunView'
import { WakeBanner } from '../features/run/WakeBanner'
import { PageNav, type Page } from '../features/shell/PageNav'
import { NeedsOkBanner } from '../features/shell/NeedsOkBanner'
import { AppHeader } from '../features/shell/AppHeader'
import { useTheme } from '../features/shell/useTheme'
import { createRun } from '../lib/api/client'
import { connectHub } from '../lib/realtime/hubClient'
import { authHeaders } from '../lib/auth/session'
import { createAudioPlayer } from '../lib/voice/audioPlayer'
import { browserEngine, canListen, listen, setSpeechEngine, speak, stopListening, stopSpeaking } from '../lib/voice/browserSpeech'
import { createServerSpeechEngine } from '../lib/voice/serverSpeech'
import { canRecord, recordAndTranscribe, stopRecording } from '../lib/voice/recorder'
import { createTalk } from '../lib/voice/talk'

const API_URL: string = (import.meta as unknown as { env: Record<string, string | undefined> }).env.VITE_API_URL ?? 'http://localhost:5080'

// Replies are spoken by the server's natural voice (Groq or ElevenLabs) when it has one; the browser's own voice speaks otherwise.
if (typeof Audio !== 'undefined') setSpeechEngine(createServerSpeechEngine({ baseUrl: API_URL, player: createAudioPlayer(), fallback: browserEngine, headers: () => authHeaders() }))

// Talking: the browser's own recognition where it has one (hold, let go, it stops). If that engine fails while the button is held
// (its cloud service is unreachable, for example), the same press carries on as a recording sent to the server.
const talk = canListen() || canRecord()
  ? createTalk({
      listen: canListen() ? listen : () => recordAndTranscribe(API_URL),
      record: () => recordAndTranscribe(API_URL),
      stopListening: canListen() ? stopListening : () => {},
      stopRecording,
      canRecord: canRecord(),
    })
  : null
const speechListen = talk ? () => talk.start() : undefined
const speechStop = talk ? () => talk.stop() : undefined

export function App() {
  const theme = useTheme()
  const [token, setTokenState] = useState(getToken)
  const changeToken = (t: string) => { setToken(t); setTokenState(t) }
  const [page, setPage] = useState<Page>('talk')
  useReleaseMic(page !== 'talk', speechStop) // the talk screen stays mounted behind the other pages
  const [chat, setChat] = useState(0)
  const [needsOk, setNeedsOk] = useState(false)
  const [projectKey, setProjectKey] = useState(0) // bumped whenever a run may have changed files
  const newChat = () => { resetConversation(); stopSpeaking(); setChat((n) => n + 1) } // a new key remounts the run screen, clearing it
  return (
    <main>
      <AppHeader
        resolvedTheme={theme.resolved}
        onToggleTheme={() => theme.setChoice(theme.resolved === 'dark' ? 'light' : 'dark')}
        onNewChat={newChat}
      >
        <LoginPanel token={token} onChange={changeToken} />
        <PageNav page={page} onChange={setPage} />
      </AppHeader>
      <WakeBanner baseUrl={API_URL} />
      <NeedsOkBanner show={needsOk && page !== 'talk'} onGo={() => setPage('talk')} />
      {page === 'settings' && <SettingsView baseUrl={API_URL} />}
      {page === 'history' && <HistoryView baseUrl={API_URL} />}
      {page === 'project' && <ProjectView baseUrl={API_URL} refreshKey={projectKey} />}
      <div hidden={page !== 'talk'}><RunView
        key={chat}
        onNeedsOk={setNeedsOk}
        onOpenProject={() => setPage('project')}
        onFilesChanged={() => setProjectKey((n) => n + 1)}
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
