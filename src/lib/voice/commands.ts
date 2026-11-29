export type VoiceCommand = 'stop' | 'confirm' | 'cancel' | 'undo'

const PHRASES = new Map<string, VoiceCommand>([
  ['stop', 'stop'], ['stop it', 'stop'], ['ruko', 'stop'], ['ruk jao', 'stop'], ['band karo', 'stop'],
  ['confirm', 'confirm'], ['confirm it', 'confirm'], ['confirmed', 'confirm'], ['haan confirm', 'confirm'], ['confirm kar do', 'confirm'],
  ['cancel', 'cancel'], ['cancel it', 'cancel'], ['nahi', 'cancel'], ['mat karo', 'cancel'], ['nahi cancel', 'cancel'],
  ['undo', 'undo'], ['undo that', 'undo'], ['undo it', 'undo'], ['wapas karo', 'undo'],
])
const PREFIX = new Set(['jarvis', 'please', 'ok', 'okay', 'hey'])

export function parseVoiceCommand(transcript: string): VoiceCommand | null {
  const words = transcript.toLowerCase().replace(/[.,!?'"’]/g, '').split(/\s+/).filter(Boolean)
  while (words.length > 0 && PREFIX.has(words[0])) words.shift()
  return PHRASES.get(words.join(' ')) ?? null
}
