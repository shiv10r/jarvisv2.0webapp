import { useEffect } from 'react'

/**
 * The microphone must not stay open out of sight: it is released when the person leaves the talk page and when the tab is hidden.
 * The talk screen stays mounted behind the other pages, so nothing else would end a tap-to-listen session.
 */
export function useReleaseMic(away: boolean, stop?: () => void): void {
  useEffect(() => { if (away) stop?.() }, [away, stop])
  useEffect(() => {
    const onChange = () => { if (document.visibilityState === 'hidden') stop?.() }
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [stop])
}
