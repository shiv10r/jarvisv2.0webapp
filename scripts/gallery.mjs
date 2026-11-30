// Screenshot gallery of the real app (no mocks): phones, tablet and laptop, dark and light, for three states.
//   node scripts/gallery.mjs [outDir]     needs the web app on :5173 and the API on :5080
// Browsers live in .cache/playwright (PLAYWRIGHT_BROWSERS_PATH). Output defaults to .cache/gallery (not committed).
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

process.env.PLAYWRIGHT_BROWSERS_PATH ??= 'C:/Users/ADMIN/Codebase/jarvisv2.0/.cache/playwright'
const url = process.env.WEB_URL ?? 'http://localhost:5173'
const out = process.argv[2] ?? 'C:/Users/ADMIN/Codebase/jarvisv2.0/.cache/gallery'
mkdirSync(out, { recursive: true })

const SIZES = [
  ['iphone-15', 393, 852], ['iphone-17-pro-max', 440, 956], ['android-360', 360, 800],
  ['android-412', 412, 915], ['ipad', 820, 1180], ['laptop', 1440, 900],
]
const THEMES = ['dark', 'light']

const browser = await chromium.launch()
const problems = []
let shots = 0

for (const [name, width, height] of SIZES) {
  for (const theme of THEMES) {
    const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: theme, deviceScaleFactor: 1 })
    const page = await ctx.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(String(e)))
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
    await page.goto(url, { waitUntil: 'networkidle' })
    await page.evaluate((t) => { document.documentElement.dataset.theme = t }, theme)
    const tag = `${name}-${theme}`

    await page.screenshot({ path: join(out, `${tag}-1-home.png`) }); shots++

    await page.fill('input[name="prompt"]', 'list the files')
    await page.click('button[type="submit"]')
    await page.waitForSelector('[data-role="answer"], [data-role="jarvis"], [data-role="problem"]', { timeout: 15000 }).catch(() => problems.push(`${tag}: no answer`))
    await page.screenshot({ path: join(out, `${tag}-2-answer.png`) }); shots++

    await page.fill('input[name="prompt"]', 'write notes.txt: hello from the gallery')
    await page.click('button[type="submit"]')
    const approval = await page.waitForSelector('[data-role="approval"]', { timeout: 15000 }).catch(() => null)
    if (approval) {
      await page.screenshot({ path: join(out, `${tag}-3-approval.png`) }); shots++
      await page.click('[data-role="deny"]').catch(() => {})
    } else problems.push(`${tag}: no approval card`)

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
    if (overflow) problems.push(`${tag}: horizontal scroll`)
    if (errors.length) problems.push(`${tag}: console errors: ${errors.slice(0, 2).join(' | ')}`)
    await ctx.close()
  }
}
await browser.close()
console.log(`${shots} screenshots in ${out}`)
console.log(problems.length ? 'PROBLEMS:\n' + problems.join('\n') : 'no horizontal scroll, no console errors, every flow produced its screen')
process.exit(problems.length ? 1 : 0)
