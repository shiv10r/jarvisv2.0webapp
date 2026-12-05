// Screenshot gallery for W7: Build mode switch, and the Usage and Memory panels in Settings. Mocked API, no network.
// Run after `npm run build`:  node scripts/gallery-w7.mjs   (output: ../../.cache/gallery/w7-*.png, or GALLERY_DIR)
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

const OUT = process.env.GALLERY_DIR ?? new URL('../../../.cache/gallery/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const PORT = 4174
const API = 'http://localhost:5080'
const SIZES = { 'iphone-393': [393, 852], 'android-360': [360, 800], 'android-412': [412, 915], 'ipad-820': [820, 1180], 'laptop-1280': [1280, 800] }
const group = (name, calls) => ({ name, calls, inputTokens: calls * 1800, outputTokens: calls * 420, costUsd: 0, latencyP50Ms: 900, latencyP95Ms: 3200 })
const usage = {
  total: group('total', 24), byRole: [group('workflow.coder', 14), group('workflow.reviewer', 6), group('workflow.planner', 4)],
  byModel: [group('groq/llama-3.3-70b-versatile', 20), group('gemini/gemini-2.5-flash', 4)], byRun: [group('run_1', 24)],
}
const notes = { items: [{ id: 'note_1', text: 'The staging server is called heron.', at: new Date().toISOString() }, { id: 'note_2', text: 'Prefer short answers.', at: new Date().toISOString() }] }
const json = (body) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { shell: true, stdio: 'ignore' })
const wait = async () => { for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) return } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 500)) } throw new Error('preview did not start') }

let sideways = 0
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
        if (u.includes('/api/v1/usage')) return route.fulfill(json(usage))
        if (u.includes('/api/v1/memory')) return route.fulfill(json(notes))
        if (u.includes('/api/v1/runners')) return route.fulfill(json({ items: [], nextCursor: null }))
        return route.fulfill({ status: 404, body: '{}', contentType: 'application/json' })
      })
      const page = await ctx.newPage()
      const shot = async (label) => {
        await page.screenshot({ path: `${OUT}/w7-${name}-${scheme}-${label}.png`, fullPage: true })
        const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        if (extra > 1) { sideways++; console.log(`sideways scroll ${extra}px: ${name} ${scheme} ${label}`) }
      }
      await page.goto(`http://localhost:${PORT}/`)
      await page.getByRole('button', { name: 'Build', exact: true }).click()
      await shot('1-build-mode')
      await page.getByRole('button', { name: 'Settings', exact: true }).click()
      await page.getByText('The staging server is called heron.').waitFor()
      await page.getByText('workflow.coder').first().waitFor()
      await shot('2-settings-usage-memory')
      await ctx.close()
    }
  }
  await browser.close()
  console.log(`gallery written to ${OUT}; screens with sideways scroll: ${sideways}`)
} finally {
  // The whole tree goes while the parent still exists: killing the shell first leaves the preview server running and holding its port.
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' })
  else server.kill()
}
process.exitCode = sideways ? 1 : 0
