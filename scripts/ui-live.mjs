// Drives the REAL Jarvis screen in a visible browser, like a person would: type, send, approve if asked, open the built app, give feedback, ask a follow-up, ask for news.
//   node scripts/ui-live.mjs [--url http://localhost:5174] [--slow 350] [--headless]
// Screenshots go to .cache/improve/ui-live-*.png. Exits 1 if any step fails.
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback }
const URL = arg('url', 'http://localhost:5174')
const OUT = 'C:/Users/ADMIN/Codebase/jarvisv2.0/.cache/improve'
mkdirSync(OUT, { recursive: true })
const headless = process.argv.includes('--headless')

let failures = 0
const step = async (name, fn) => {
  process.stdout.write(`\n> ${name}\n`)
  try { const note = await fn(); console.log(`  PASS${note ? '  ' + note : ''}`) }
  catch (e) { failures++; console.log(`  FAIL  ${String(e).split('\n')[0].slice(0, 220)}`) }
}

const browser = await chromium.launch({ headless, slowMo: Number(arg('slow', '350')), args: ['--window-size=1280,900'] })
const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } })
const page = await ctx.newPage()
const pageErrors = []
page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 160)))
const shot = (name) => page.screenshot({ path: `${OUT}/ui-live-${name}.png`, fullPage: true })

/** Types a request, sends it, approves any approval card like a person tapping Approve, and waits until the answer is finished ("Did that work?" shows). */
async function ask(text) {
  const box = page.getByPlaceholder('Or type a request')
  await box.fill(text)
  await page.getByRole('button', { name: 'Send' }).click()
  const feedback = page.locator('[data-role="feedback"]')
  const deadline = Date.now() + 120000
  while (Date.now() < deadline) {
    const approve = page.locator('[data-role="approve"]')
    if (await approve.count() && await approve.first().isEnabled().catch(() => false)) { console.log('  (an approval card appeared: tapping Approve)'); await approve.first().click() }
    if (await feedback.count()) return
    await page.waitForTimeout(700)
  }
  throw new Error('the answer did not finish in 120 s')
}
const answerText = async () => (await page.locator('main').innerText()).replace(/\s+/g, ' ')

await step('open Jarvis', async () => {
  await page.goto(URL, { waitUntil: 'networkidle' })
  await page.getByPlaceholder('Or type a request').waitFor({ timeout: 15000 })
  await shot('1-home')
})

await step('plain chat: "Hi Jarvis, how are you today?"', async () => {
  await ask('Hi Jarvis, how are you today?')
  const t = await answerText()
  if (/running without a model key|busy or at their free limit/i.test(t)) throw new Error('got the offline brain, not the real model')
  await shot('2-chat')
  return 'the real model answered'
})

await step('news: "What is the latest news about artificial intelligence?"', async () => {
  await ask('What is the latest news about artificial intelligence? Two headlines with their sources, please.')
  const t = await answerText()
  if (!/web search|Searching the web|news/i.test(t)) throw new Error('no sign of a web search on screen')
  await shot('3-news')
})

let previewHref = ''
await step('build: "Create a React dashboard for managing forms"', async () => {
  await ask('Create a React dashboard for managing forms in the folder "live-dash": a list of forms, a New Form button and a simple form builder. Make it look finished.')
  const link = page.locator('[data-role="preview"] a').first()
  await link.waitFor({ timeout: 15000 })
  previewHref = (await link.getAttribute('href')) ?? ''
  await shot('4-built')
  return previewHref
})

await step('open the built app in a new tab and use it', async () => {
  const [popup] = await Promise.all([ctx.waitForEvent('page'), page.locator('[data-role="preview"] a').first().click()])
  const errs = []
  popup.on('pageerror', (e) => errs.push(String(e).slice(0, 160)))
  await popup.waitForLoadState('networkidle').catch(() => {})
  await popup.waitForTimeout(1500)
  const text = (await popup.locator('body').innerText()).trim()
  if (errs.length) throw new Error('the built page has a script error: ' + errs[0])
  if (text.length < 10) throw new Error('the built page is blank')
  await popup.screenshot({ path: `${OUT}/ui-live-5-app.png`, fullPage: true })
  const before = await popup.locator('input, textarea').count()
  await popup.getByRole('button', { name: /new|create|add/i }).first().click({ timeout: 5000 })
  await popup.waitForTimeout(800)
  const after = await popup.locator('input, textarea').count()
  await popup.screenshot({ path: `${OUT}/ui-live-6-app-used.png`, fullPage: true })
  await popup.close()
  if (!(after > before || (await popup.locator('body').innerText().catch(() => '')).length > text.length)) throw new Error('the New Form button did nothing')
  return `${text.length} characters on the page, inputs ${before} to ${after}`
})

await step('feedback: "It worked"', async () => {
  await page.bringToFront()
  await page.locator('[data-role="feedback-good"]').click()
  await page.locator('[data-role="feedback-done"]').waitFor({ timeout: 8000 })
  await shot('7-feedback')
})

await step('follow-up in the same chat: "Now add a dark mode toggle to the same app"', async () => {
  await ask('Now add a dark mode toggle button to the same app.')
  const t = await answerText()
  if (/new folder|from scratch/i.test(t)) throw new Error('it started over')
  const [popup] = await Promise.all([ctx.waitForEvent('page'), page.locator('[data-role="preview"] a').first().click()])
  await popup.waitForLoadState('networkidle').catch(() => {})
  await popup.waitForTimeout(1500)
  const hasToggle = await popup.getByRole('button', { name: /dark|light|theme|mode/i }).count()
  await popup.screenshot({ path: `${OUT}/ui-live-8-dark-toggle.png`, fullPage: true })
  await popup.close()
  if (!hasToggle) throw new Error('no dark mode button on the page')
})

await step('no script errors on the Jarvis screen itself', async () => {
  if (pageErrors.length) throw new Error(pageErrors[0])
})

console.log(`\n${failures === 0 ? 'ALL STEPS PASSED' : failures + ' STEP(S) FAILED'}   screenshots: ${OUT}/ui-live-*.png`)
await page.waitForTimeout(2500)
await browser.close()
process.exit(failures === 0 ? 0 : 1)
