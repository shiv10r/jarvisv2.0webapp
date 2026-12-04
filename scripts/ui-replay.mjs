// Replays what the OWNER actually did (loose requests, an existing workspace, then "I can't see the file"), in a visible browser, and checks what a person would check:
// is there a button to open the app, does the Project page show the files, the code and the running app, do the other screens work.
//   node scripts/ui-replay.mjs [--url http://localhost:5174] [--headless]
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback }
const URL = arg('url', 'http://localhost:5174')
const OUT = 'C:/Users/ADMIN/Codebase/jarvisv2.0/.cache/improve'
mkdirSync(OUT, { recursive: true })
let failures = 0
const step = async (name, fn) => {
  process.stdout.write(`\n> ${name}\n`)
  try { const note = await fn(); console.log(`  PASS${note ? '  ' + note : ''}`) } catch (e) { failures++; console.log(`  FAIL  ${String(e).split('\n')[0].slice(0, 230)}`); await page.screenshot({ path: `${OUT}/ui-replay-FAIL-${failures}.png`, fullPage: true }).catch(() => {}) }
}

const browser = await chromium.launch({ headless: process.argv.includes('--headless'), slowMo: 300, args: ['--window-size=1400,950'] })
const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } })
const page = await ctx.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)))
const shot = (n) => page.screenshot({ path: `${OUT}/ui-replay-${n}.png`, fullPage: true })

async function ask(text) {
  await page.getByPlaceholder('Or type a request').fill(text)
  await page.getByRole('button', { name: 'Send' }).click()
  const deadline = Date.now() + 120000
  while (Date.now() < deadline) {
    const approve = page.locator('[data-role="approve"]')
    if (await approve.count() && await approve.first().isEnabled().catch(() => false)) { console.log('  (approval card: tapping Approve)'); await approve.first().click() }
    if (await page.locator('[data-role="feedback"]').count()) return
    await page.waitForTimeout(700)
  }
  throw new Error('the answer did not finish in 120 s')
}

await step('open Jarvis; the header has Project, History, Settings and no dead mode tabs', async () => {
  await page.goto(URL, { waitUntil: 'networkidle' })
  for (const name of ['Project', 'History', 'Settings']) await page.getByRole('button', { name, exact: true }).waitFor({ timeout: 8000 })
  const dead = await page.getByRole('button', { name: /^(Code|Build|Owner)$/ }).count()
  if (dead) throw new Error(`${dead} dead mode tab(s) still shown`)
})

await step('the owner\'s own loose request: "get me react dashboard"', async () => {
  await ask('get me react dashboard')
  const t = (await page.locator('main').innerText()).replace(/\s+/g, ' ')
  if (/toolbar|right-click|left-hand file list|Open in Browser/i.test(t)) throw new Error('it talked about an editor toolbar again: ' + t.slice(0, 160))
  await page.locator('[data-role="preview"] a').first().waitFor({ timeout: 10000 })
  await page.locator('[data-role="open-project"]').waitFor({ timeout: 5000 })
  await shot('1-asked')
  return 'the green Open button and "See the files and code" are there'
})

await step('the owner\'s follow-up: "I can\'t see the file"', async () => {
  await ask("I can't see the file")
  const t = (await page.locator('main').innerText()).replace(/\s+/g, ' ')
  if (/toolbar|right-click|left-hand file list|Open in Browser|IDE|editor/i.test(t)) throw new Error('it invented an editor again: ' + t.slice(0, 200))
  await page.locator('[data-role="preview"] a').first().waitFor({ timeout: 8000 }).catch(() => { throw new Error('no Open button after the follow-up') })
  await shot('2-cant-see')
})

await step('"See the files and code" opens the Project page with the file list, the code and the running app', async () => {
  await page.locator('[data-role="open-project"]').click()
  await page.locator('[data-role="project"]').waitFor({ timeout: 8000 })
  await page.locator('[data-role="project-files"] button').first().waitFor({ timeout: 8000 })
  const files = await page.locator('[data-role="project-files"] button').count()
  const codeText = (await page.locator('[data-role="project-code"]').innerText()).trim()
  if (codeText.length < 20) throw new Error('the code panel is empty')
  const frame = page.frameLocator('[data-role="project-preview"] iframe')
  await frame.locator('body').waitFor({ timeout: 10000 })
  await page.waitForTimeout(2000)
  const appText = (await frame.locator('body').innerText().catch(() => '')).trim()
  await shot('3-project')
  if (appText.length < 5) throw new Error('the live app panel is blank')
  return `${files} files listed, ${codeText.length} characters of code, app shows "${appText.slice(0, 40).replace(/\s+/g, ' ')}"`
})

await step('clicking another file shows its code; Refresh works', async () => {
  const buttons = page.locator('[data-role="project-files"] button')
  const n = await buttons.count()
  let clicked = ''
  for (let i = 0; i < n; i++) { const label = (await buttons.nth(i).innerText()).trim(); if (/\.js$/.test(label)) { clicked = label; await buttons.nth(i).click(); break } }
  if (!clicked) throw new Error('no script in the file list')
  await page.waitForTimeout(800)
  const code = await page.locator('[data-role="project-code"]').innerText()
  if (!code.includes(clicked)) throw new Error('the code panel does not show ' + clicked)
  await page.locator('[data-role="project-refresh"]').click()
  await page.waitForTimeout(800)
  await shot('4-file')
  return clicked
})

await step('History and Settings open and show content (not frozen)', async () => {
  await page.getByRole('button', { name: 'History', exact: true }).click()
  await page.locator('[role="tab"]').first().waitFor({ timeout: 8000 })
  await page.getByRole('button', { name: /Back to talk|History/ }).first().click().catch(() => {})
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.locator('[data-role="voice"]').waitFor({ timeout: 8000 })
  const voice = (await page.locator('[data-role="voice"]').innerText()).slice(0, 80)
  await shot('5-settings')
  return 'Settings voice row: ' + voice
})

await step('no script errors on the Jarvis screen', async () => { if (errors.length) throw new Error(errors[0]) })

console.log(`\n${failures === 0 ? 'ALL STEPS PASSED' : failures + ' STEP(S) FAILED'}   screenshots: ${OUT}/ui-replay-*.png`)
await page.waitForTimeout(2500)
await browser.close()
process.exit(failures === 0 ? 0 : 1)
