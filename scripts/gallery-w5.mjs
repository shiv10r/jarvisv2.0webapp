// Screenshot gallery for History, Audit, Settings and the paired-computers panel. Mocked API, no network. Run after `npm run build`:
//   node scripts/gallery-w5.mjs   (output: ../../.cache/gallery/w5-*.png, or GALLERY_DIR)
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

const OUT = process.env.GALLERY_DIR ?? new URL('../../../.cache/gallery/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const PORT = 4173
const API = 'http://localhost:5080'
const SIZES = { 'iphone-393': [393, 852], 'android-360': [360, 800], 'android-412': [412, 915], 'ipad-820': [820, 1180], 'laptop-1280': [1280, 800] }
const now = Date.now()
const iso = (m) => new Date(now - m * 60000).toISOString()
const runs = [
  { id: 'run_1', status: 'succeeded', title: 'Summarise the README', createdAt: iso(5), endedAt: iso(4) },
  { id: 'run_2', status: 'failed', title: 'Delete the temp folder', createdAt: iso(90), endedAt: iso(89) },
  { id: 'run_3', status: 'running', title: 'Run the unit tests', createdAt: iso(1500), endedAt: null },
]
const audit = [
  { id: 'a1', at: iso(5), kind: 'tool', tool: 'fs.read', tier: 'T0', decision: 'allow', summary: 'Read README.md' },
  { id: 'a2', at: iso(90), kind: 'tool', tool: 'fs.delete', tier: 'T2', decision: 'deny', summary: 'Delete temp (denied)' },
]
const runners = [{ id: 'rnr_1', name: 'owner-pc', os: 'windows', online: true, sandbox: 'lite' }]
const json = (body) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { shell: true, stdio: 'ignore' })
const wait = async () => { for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) return } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 500)) } throw new Error('preview did not start') }

try {
  mkdirSync(OUT, { recursive: true })
  await wait()
  const browser = await chromium.launch()
  for (const [name, [width, height]] of Object.entries(SIZES)) {
    for (const scheme of ['dark', 'light']) {
      const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, deviceScaleFactor: 2 })
      await ctx.addInitScript(() => { localStorage.setItem('jarvis.token', 'demo-owner-token-1234') })
      await ctx.route(`${API}/**`, (route) => {
        const u = route.request().url()
        if (u.includes('/api/v1/runs')) return route.fulfill(json({ items: runs, nextCursor: null }))
        if (u.includes('/api/v1/audit')) return route.fulfill(json({ items: audit, nextCursor: null }))
        if (u.includes('/api/v1/runners')) return route.fulfill(json({ items: runners, nextCursor: null }))
        return route.fulfill({ status: 404, body: '{}', contentType: 'application/json' })
      })
      const page = await ctx.newPage()
      const shot = (label) => page.screenshot({ path: `${OUT}/w5-${name}-${scheme}-${label}.png`, fullPage: true })
      await page.goto(`http://localhost:${PORT}/`)
      await page.getByRole('button', { name: 'History', exact: true }).click()
      await page.getByText('Summarise the README').waitFor()
      await shot('1-history')
      await page.getByRole('tab', { name: /audit/i }).click().catch(() => {})
      await page.waitForTimeout(150)
      await shot('2-audit')
      await page.getByRole('button', { name: 'Back to talk' }).first().click()
      await page.getByRole('button', { name: 'Settings', exact: true }).click()
      await page.getByText('owner-pc').waitFor()
      await shot('3-settings-runners')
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
