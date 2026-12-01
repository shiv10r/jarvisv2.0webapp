// Chooses the most natural voice the browser already has (free, no key). Pure: the same list always gives the same answer.

export type VoiceInfo = { name: string; lang: string; localService?: boolean }

const GOOD = [/natural/i, /neural/i, /online/i, /premium/i, /enhanced/i]
const OKAY = [/google/i, /siri/i, /samantha/i, /daniel/i, /aria/i, /jenny/i, /guy\b/i, /ryan/i, /sonia/i]
const ROBOTIC = [/\bdavid\b/i, /\bzira\b/i, /\bmark\b/i, /espeak/i, /compact/i, /fred/i, /junior/i, /\bralph\b/i]

/** Higher is more natural. A voice in the wrong language never beats one in the right language. */
export function scoreVoice(v: VoiceInfo, lang: string): number {
  const want = (lang || 'en').toLowerCase()
  const have = (v.lang || '').toLowerCase()
  let s = 0
  if (have === want) s += 100
  else if (have.split('-')[0] === want.split('-')[0]) s += 80
  else return -1000
  if (GOOD.some((r) => r.test(v.name))) s += 50
  if (OKAY.some((r) => r.test(v.name))) s += 15
  if (ROBOTIC.some((r) => r.test(v.name))) s -= 40
  if (v.localService === false) s += 10 // cloud voices from the browser vendor are usually the natural ones
  return s
}

/** The best voice for the language, or null when there is none (the browser then uses its default). */
export function pickVoice<T extends VoiceInfo>(voices: readonly T[], lang: string): T | null {
  let best: T | null = null
  let bestScore = -Infinity
  for (const v of voices) {
    const s = scoreVoice(v, lang)
    if (s > bestScore) { best = v; bestScore = s }
  }
  return best && bestScore > -1000 ? best : null
}
