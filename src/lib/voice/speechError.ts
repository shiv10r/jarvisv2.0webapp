const MESSAGES: Record<string, string> = {
  'not-allowed': 'The microphone is blocked for this site. Click the lock icon next to the address, allow the microphone, then try again.',
  'service-not-allowed': "The browser's speech service is switched off for this site.",
  network: "The browser's speech service could not be reached.",
  'audio-capture': 'No microphone was found. Plug one in or choose one in the browser settings.',
  unstable: "The browser's speech recognition keeps stopping by itself.",
  'language-not-supported': "The browser's speech recognition does not support this language.",
}

/** Why listening failed, in a sentence a person can act on. `code` is the browser's own error name. */
export class SpeechError extends Error {
  readonly code: string
  constructor(code: string, message?: string) {
    super(message ?? MESSAGES[code] ?? 'Listening stopped unexpectedly. Try again, or type your request.')
    this.name = 'SpeechError'
    this.code = code
  }
}
