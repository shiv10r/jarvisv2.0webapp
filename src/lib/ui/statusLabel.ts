type Tone = 'ok' | 'bad' | 'busy' | 'muted'
type StatusLabel = { text: string; tone: Tone }

const unknownLabel: StatusLabel = { text: 'Unknown', tone: 'muted' }

const labels: Record<string, StatusLabel> = {
  succeeded: { text: 'Done', tone: 'ok' },
  failed: { text: 'Failed', tone: 'bad' },
  running: { text: 'Working', tone: 'busy' },
  queued: { text: 'Waiting', tone: 'busy' },
  cancelled: { text: 'Stopped', tone: 'muted' },
  denied: { text: 'Denied', tone: 'bad' }
}

export function statusLabel(status: string | undefined): StatusLabel {
  if (typeof status !== 'string' || !Object.hasOwn(labels, status)) return unknownLabel
  return labels[status] ?? unknownLabel
}
