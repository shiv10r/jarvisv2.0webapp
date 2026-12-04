import { getDeviceId, getToken } from '../../lib/auth/session'
import { voiceInUse } from '../../lib/voice/browserSpeech'
import { maskSecret } from '../../lib/ui/maskSecret'
import { parseOrigins } from '../../lib/ui/parseOrigins'
import { validDeviceId } from '../../lib/ui/validDeviceId'
import { RunnersPanel } from './RunnersPanel'
import { MemoryPanel } from '../insights/MemoryPanel'
import { UsagePanel } from '../insights/UsagePanel'
import styles from './SettingsView.module.css'

type Props = {
  baseUrl: string
  /** Allowed origins as typed by the owner (comma separated). Shown cleaned, so a typo is visible before it is used. */
  origins?: string
  /** Hide the paired-computers panel (tests of the plain settings). */
  showRunners?: boolean
  token?: string
  deviceId?: string
}

/** What this browser is set up with. Read only: the token is shown masked, never in full. */
export function SettingsView({ baseUrl, origins = '', token = getToken(), deviceId = getDeviceId(), showRunners = true }: Props) {
  const clean = parseOrigins(origins)
  const idOk = validDeviceId(deviceId)
  return (
    <>
    <section className={styles.root} aria-label="Settings" data-role="settings">
      <dl className={styles.list}>
        <dt>API address</dt>
        <dd data-role="api">{baseUrl}</dd>
        <dt>Owner token</dt>
        <dd data-role="token">{token ? maskSecret(token) : 'Not signed in'}</dd>
        <dt>This device</dt>
        <dd data-role="device">{deviceId}{idOk ? '' : ' (not a valid device id; the server will refuse it)'}</dd>
        <dt>Voice</dt>
        <dd data-role="voice">{voiceInUse()}{' (the most natural voice your browser has; Microsoft Edge has the best free ones)'}</dd>
        <dt>Allowed origins</dt>
        <dd data-role="origins">{clean.length ? clean.join(', ') : 'None set'}</dd>
      </dl>
    </section>
    {showRunners && token && <RunnersPanel baseUrl={baseUrl} />}
    {showRunners && token && <MemoryPanel baseUrl={baseUrl} />}
    {showRunners && token && <UsagePanel baseUrl={baseUrl} />}
    </>
  )
}
