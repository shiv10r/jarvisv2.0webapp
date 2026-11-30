// Real-browser check of the server-side voice path: no built-in speech recognition, fake microphone, tap to record, tap to stop,
// and the recording must reach POST /api/v1/voice/transcribe and come back 200.
//   node scripts/e2e-voice.mjs      needs the web app on :5173 and the API on :5080 started with Jarvis__Transcriber=stub
import { chromium } from '@playwright/test'

process.env.PLAYWRIGHT_BROWSERS_PATH ??= 'C:/Users/ADMIN/Codebase/jarvisv2.0/.cache/playwright'
const url = process.env.WEB_URL ?? 'http://localhost:5173'
let failed = 0
const check = (name, ok, extra = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? ': ' + extra : ''}`); if (!ok) failed++ }

const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] })
const ctx = await browser.newContext({ permissions: ['microphone'], viewport: { width: 393, height: 852 } })
const page = await ctx.newPage()
// Make this browser look like one without built-in speech recognition (Firefox, some iOS versions).
await page.addInitScript(() => { delete window.SpeechRecognition; delete window.webkitSpeechRecognition })
await page.goto(url, { waitUntil: 'networkidle' })

check('the mic button is offered through the recording path', (await page.$('[data-role="mic"]')) !== null)
const posted = page.waitForResponse((r) => r.url().endsWith('/api/v1/voice/transcribe') && r.request().method() === 'POST', { timeout: 15000 })
await page.click('[data-role="mic"]')
await page.waitForTimeout(1800)
await page.click('[data-role="mic"]') // the second tap stops the recording
const res = await posted.catch(() => null)
check('the recording was uploaded to the transcription endpoint', res !== null)
check('the endpoint answered 200', res?.status() === 200, String(res?.status()))
const type = res?.request().headers()['content-type'] ?? ''
check('it was sent as audio', type.startsWith('audio/'), type)
await browser.close()
console.log(failed ? `${failed} check(s) failed` : 'all checks passed')
process.exit(failed ? 1 : 0)
