type Run = { id: string; startedAt: string; title: string }

type Entry = { run: Run; time: number; index: number }

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const dayLength = 86_400_000

const dayOf = (time: number) => Math.floor(time / dayLength) * dayLength

const labelFor = (day: number, today: number) => {
  if (day === today) return 'Today'
  if (day === today - dayLength) return 'Yesterday'
  const date = new Date(day)
  return `${weekdays[date.getUTCDay()]} ${date.getUTCDate()} ${months[date.getUTCMonth()]}`
}

export function groupRunsByDay(runs: Run[], now: Date): { label: string; runs: Run[] }[] {
  if (!Array.isArray(runs)) return []

  let nowTime = 0
  try {
    if (now instanceof Date) {
      const time = now.getTime()
      if (Number.isFinite(time)) nowTime = time
    }
  } catch {
    nowTime = 0
  }
  const today = dayOf(nowTime)
  const groups = new Map<number, Entry[]>()
  const invalid: Entry[] = []

  for (let index = 0; index < runs.length; index += 1) {
    const run = runs[index]
    let time = Number.NaN
    try {
      if (run && typeof run.startedAt === 'string') time = new Date(run.startedAt).getTime()
    } catch {
      time = Number.NaN
    }
    if (!Number.isFinite(time)) {
      invalid.push({ run, time: 0, index })
      continue
    }
    const day = dayOf(time)
    const entries = groups.get(day)
    if (entries) entries.push({ run, time, index })
    else groups.set(day, [{ run, time, index }])
  }

  const result = Array.from(groups.keys())
    .sort((a, b) => b - a)
    .map((day) => ({
      label: labelFor(day, today),
      runs: (groups.get(day) ?? [])
        .slice()
        .sort((a, b) => b.time - a.time || a.index - b.index)
        .map((entry) => entry.run)
    }))

  if (invalid.length > 0) {
    result.push({
      label: 'Earlier',
      runs: invalid.slice().sort((a, b) => a.index - b.index).map((entry) => entry.run)
    })
  }

  return result
}
