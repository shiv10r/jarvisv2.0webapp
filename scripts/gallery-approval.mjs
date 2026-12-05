// Gallery of the approval card for each kind (tap, tap_voice, tap_count, pin), phones to laptop, dark and light. No API needed.
//   node scripts/gallery-approval.mjs   (output: ../../.cache/gallery/approval-*.png, or GALLERY_DIR)
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

const OUT = process.env.GALLERY_DIR ?? new URL('../../../.cache/gallery/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const PORT = 5199
const SIZES = { 'iphone-393': [393, 852], 'android-360': [360, 800], 'ipad-820': [820, 1180], 'laptop-1280': [1280, 800] }
const server = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { shell: true, stdio: 'ignore' })
const url = (kind, theme) => `http://localhost:${PORT}/scripts/harness/approval.html?kind=${kind}&theme=${theme}`
const wait = async () => { for (let i = 0; i < 60; i++) { try { if ((await fetch(url('tap', 'dark'))).ok) return } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 500)) } throw new Error('vite did not start') }

try {
  mkdirSync(OUT, { recursive: true })
  await wait()
  const browser = await chromium.launch()
  for (const [name, [width, height]] of Object.entries(SIZES)) {
    for (const theme of ['dark', 'light']) {
      const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: theme, deviceScaleFactor: 2 })
      const page = await ctx.newPage()
      for (const kind of ['tap', 'tap_voice', 'tap_count', 'pin']) {
        await page.goto(url(kind, theme))
        await page.locator('[data-role="approval"]').waitFor()
        if (kind === 'pin') await page.locator('[data-role="pin"]').fill('4821')
        if (kind === 'tap_count') await page.locator('[data-role="count"]').fill('3')
        await page.locator('[data-role="approval"]').screenshot({ path: `${OUT}/approval-${name}-${theme}-${kind}.png` })
      }
      await ctx.close()
    }
  }
  await browser.close()
  console.log(`gallery written to ${OUT}`)
} finally {
  // The whole tree goes while the parent still exists: killing the shell first leaves the preview server running and holding its port.
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' })
  else server.kill()
}
