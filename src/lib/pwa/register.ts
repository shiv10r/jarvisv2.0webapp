/** Registers the service worker in production builds only, so development never serves stale files. Failure is silent: the app works without it. */
export function registerServiceWorker(env: { PROD: boolean } = (import.meta as unknown as { env: { PROD: boolean } }).env): void {
  if (!env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
  window.addEventListener('load', () => { void navigator.serviceWorker.register('/sw.js').catch(() => undefined) })
}
