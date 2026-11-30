export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '0s'

  if (ms < 1000) return seconds(ms / 1000)
  if (ms < 60000) return seconds(ms / 1000)

  if (ms < 3600000) {
    const minutes = Math.floor(ms / 60000)
    const restSeconds = Math.floor((ms % 60000) / 1000)
    return restSeconds === 0 ? `${minutes}m` : `${minutes}m ${restSeconds}s`
  }

  const hours = Math.floor(ms / 3600000)
  const restMinutes = Math.floor((ms % 3600000) / 60000)
  return restMinutes === 0 ? `${hours}h` : `${hours}h ${restMinutes}m`
}

function seconds(value: number): string {
  const text = (Math.round(value * 10) / 10).toFixed(1)
  return `${text.endsWith('.0') ? text.slice(0, -2) : text}s`
}
