import styles from './NeedsOkBanner.module.css'

export type NeedsOkBannerProps = {
  /** An approval is waiting and the person is not on the talk screen. */
  show: boolean
  onGo: () => void
}

/** Shown on History and Settings when Jarvis is waiting for an OK, so an approval is never hidden behind another page. */
export function NeedsOkBanner({ show, onGo }: NeedsOkBannerProps) {
  if (!show) return null
  return (
    <div className={styles.banner} role="alert" data-role="needs-ok">
      <span>Jarvis needs your OK.</span>
      <button type="button" className={styles.go} onClick={onGo}>Review it</button>
    </div>
  )
}
