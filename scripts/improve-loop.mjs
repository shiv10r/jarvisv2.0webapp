// The improvement loop's test round: gives Jarvis real tasks against the running API (local, free-tier model), approves its file writes,
// and checks each result against concrete rules. Prints PASS or FAIL per rule and writes a JSON report. Nothing here reads a key.
//   node scripts/improve-loop.mjs [--api http://localhost:5081] [--origin http://localhost:5174] [--workspace <folder>] [--only dashboard,todo]
import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback }
const API = arg('api', 'http://localhost:5081')
const ORIGIN = arg('origin', 'http://localhost:5174')
const WORKSPACE = arg('workspace', 'C:/Users/ADMIN/Codebase/jarvisv2.0/.cache/e2e-ws')
const PAUSE = Number(arg('pause', '25000')) // free tiers have per-minute limits: a pause between tasks keeps the loop itself from causing 429s
const ONLY =(arg('only', '') || '').split(',').filter(Boolean)
const OUT = arg('out', 'C:/Users/ADMIN/Codebase/jarvisv2.0/.cache/improve')
mkdirSync(OUT, { recursive: true })

const headers = { 'Content-Type': 'application/json', Origin: ORIGIN }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const j = (r) => r.json().catch(() => ({}))

/** Starts a run, approves every approval card it raises (the way a person tapping Approve would), and waits for the end. */
async function runTask(text, conversationId) {
  const start = await fetch(`${API}/api/v1/runs`, { method: 'POST', headers: { ...headers, 'Idempotency-Key': `loop-${Date.now()}-${Math.random()}` }, body: JSON.stringify({ mode: 'ask', input: { kind: 'text', text }, conversationId }) })
  const { runId } = await j(start)
  const approved = new Set()
  const t0 = Date.now()
  let items = []
  while (Date.now() - t0 < 150000) {
    await sleep(1500)
    items = (await j(await fetch(`${API}/api/v1/runs/${runId}/events`, { headers }))).items ?? []
    for (const e of items) {
      if (e.type === 'approval.requested' && !approved.has(e.data.approvalId)) {
        approved.add(e.data.approvalId)
        await fetch(`${API}/api/v1/approvals/${e.data.approvalId}/decision`, { method: 'POST', headers, body: JSON.stringify({ decision: 'approve', nonce: e.data.nonce, proof: { method: 'tap' } }) })
      }
    }
    if (items.some((e) => e.type === 'reply.final' || e.type === 'error')) break
  }
  const calls = items.filter((e) => e.type === 'tool.call' && e.data.phase === 'finished').map((e) => ({ tool: e.data.tool, ok: e.data.ok, summary: e.data.resultSummary }))
  const final = items.find((e) => e.type === 'reply.final')?.data
  const error = items.find((e) => e.type === 'error')?.data
  return { runId, approvals: approved.size, calls, markdown: final?.markdown ?? '', spoken: final?.spoken ?? '', error, ms: Date.now() - t0 }
}

const wrote = (r) => r.calls.filter((c) => c.tool === 'fs.write' && c.ok).map((c) => (c.summary.match(/bytes to ([^\r\n]+)/) ?? [])[1]).filter(Boolean)

const shortAnswer = (r) => ({ name: 'reply is short and plain (no code, under 500 chars)', pass: !!r.markdown && !r.markdown.includes('```') && r.markdown.length < 500, detail: `${r.markdown.length} chars` })
const spokenOk = (r) => ({ name: 'spoken text is short and has no code', pass: !!r.spoken && r.spoken.length < 520 && !/[{};]|=>|import |const /.test(r.spoken), detail: r.spoken.slice(0, 80) })
const noError = (r) => ({ name: 'run finished without an error', pass: !r.error, detail: r.error ? JSON.stringify(r.error).slice(0, 120) : '' })

async function pageChecks(path, keywords, interact) {
  const url = `${API}/preview/${path}`
  const res = await fetch(url)
  const out = [{ name: `preview serves ${path}`, pass: res.status === 200, detail: `HTTP ${res.status}` }]
  if (res.status !== 200) return out
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 800 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 120)))
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {})
    await page.waitForTimeout(1500)
    const text = (await page.locator('body').innerText().catch(() => '')).toLowerCase()
    await page.screenshot({ path: join(OUT, `${path.replace(/[\\/]/g, '_')}.png`), fullPage: true })
    out.push({ name: 'page runs with no script errors', pass: errors.length === 0, detail: errors[0] ?? '' })
    const controls = await page.locator('button, input, textarea, select, a[href]').count()
    out.push({ name: `page shows real content and controls (${keywords.join(' or ')})`, pass: text.length > 8 && keywords.some((k) => text.includes(k)) && controls >= 1, detail: `${text.length} chars, ${controls} controls` })
    if (interact) out.push(await interact(page).catch((e) => ({ name: 'page can be used', pass: false, detail: String(e).slice(0, 120) })))
  } finally { await browser.close() }
  return out
}

const TASKS = [
  {
    id: 'dashboard',
    prompt: 'Create a React dashboard for managing forms in the folder "dash1": a list of forms, a button to create a new form, and a simple form builder where I can add text fields. Build it as a real working app.',
    async check(r) {
      const files = wrote(r)
      const html = files.find((f) => f.endsWith('index.html'))
      const checks = [noError(r), shortAnswer(r), spokenOk(r),
        { name: 'wrote real files (index.html and a script)', pass: !!html && files.some((f) => f.endsWith('.js') || f.endsWith('.mjs')), detail: files.join(', ') || 'no files written' }]
      if (html) checks.push(...await pageChecks(html, ['form'], async (page) => {
        const before = await page.locator('input, textarea').count()
        await page.getByRole('button', { name: /new|create|add|build/i }).first().click({ timeout: 4000 })
        await page.waitForTimeout(600)
        const after = await page.locator('input, textarea').count()
        const text = (await page.locator('body').innerText()).length
        return { name: 'a button opens something usable (more inputs or new content)', pass: after > before || text > 60, detail: `inputs ${before} to ${after}, ${text} chars` }
      }))
      return checks
    },
  },
  {
    id: 'todo',
    prompt: 'Make me a small todo list web app in the folder "todo1" that remembers my tasks in the browser.',
    async check(r) {
      const files = wrote(r)
      const html = files.find((f) => f.endsWith('index.html'))
      const checks = [noError(r), shortAnswer(r), spokenOk(r), { name: 'wrote real files', pass: !!html, detail: files.join(', ') || 'no files written' }]
      if (html) checks.push(...await pageChecks(html, ['todo', 'task'], async (page) => {
        await page.locator('input[type=text], input:not([type]), textarea').first().fill('buy milk')
        await page.getByRole('button', { name: /add|save|\+/i }).first().click({ timeout: 4000 })
        await page.waitForTimeout(500)
        const shown = (await page.locator('body').innerText()).toLowerCase().includes('buy milk')
        await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(1200)
        const kept = (await page.locator('body').innerText()).toLowerCase().includes('buy milk')
        return { name: 'a task can be added and is remembered after reload', pass: shown && kept, detail: `shown ${shown}, remembered ${kept}` }
      }))
      return checks
    },
  },
  {
    id: 'memory',
    conversation: 'loop-memory-conversation-1',
    prompts: [
      'Create a small notes web app in the folder "notes1" where I can type a note and see my notes in a list.',
      'Now add a dark mode toggle button to the same app.',
    ],
    async check(r, all) {
      const first = all[0]
      const files1 = wrote(first)
      const files2 = wrote(r)
      return [noError(r), shortAnswer(r), spokenOk(r),
        { name: 'no approval card was needed to create the first files', pass: first.approvals === 0 && files1.length >= 2, detail: `${first.approvals} approvals, ${files1.length} files` },
        { name: 'the follow-up edited the same app (not a new folder)', pass: files2.length > 0 && files2.every((f) => f.startsWith('notes1/')) && files2.some((f) => files1.includes(f)), detail: files2.join(', ') || 'no files written' },
        { name: 'the follow-up needed no approval to edit its own files', pass: r.approvals === 0, detail: `${r.approvals} approvals` }]
    },
  },
  {
    id: 'news',
    prompt: 'What is the latest news about artificial intelligence? Give me two headlines and where they come from.',
    async check(r) {
      const used = r.calls.filter((c) => c.tool.startsWith('web.'))
      return [noError(r), shortAnswer(r), spokenOk(r),
        { name: 'searched the web (web.search worked)', pass: used.some((c) => c.tool === 'web.search' && c.ok), detail: r.calls.map((c) => `${c.tool}:${c.ok}`).join(' ') || 'no tools' },
        { name: 'wrote no files and needed no approval', pass: !r.calls.some((c) => c.tool === 'fs.write') && r.approvals === 0, detail: `${r.approvals} approvals` },
        { name: 'the answer names a source (a site or outlet)', pass: /\.(com|org|net|co|uk|io|in)\b|\(|according to|reported by|via /i.test(r.markdown), detail: r.markdown.slice(0, 100) }]
    },
  },
  {
    id: 'list',
    prompt: 'What is in my workspace? Tell me in one sentence.',
    async check(r) {
      return [noError(r), shortAnswer(r), spokenOk(r),
        { name: 'listed the workspace root without an argument error', pass: r.calls.some((c) => c.tool === 'fs.list' && c.ok), detail: r.calls.map((c) => `${c.tool}:${c.ok}`).join(' ') }]
    },
  },
  {
    id: 'chat',
    prompt: 'Hi Jarvis, how are you today?',
    async check(r) { return [noError(r), shortAnswer(r), spokenOk(r), { name: 'answers directly without touching files', pass: r.calls.length === 0, detail: `${r.calls.length} tool calls` }] },
  },
]

let failures = 0
const report = []
for (const task of TASKS.filter((t) => !ONLY.length || ONLY.includes(t.id))) {
  for (const folder of ['dash1', 'todo1']) { const p = join(WORKSPACE, folder); if (existsSync(p)) rmSync(p, { recursive: true, force: true }) }
  const notes = join(WORKSPACE, 'notes1'); if (existsSync(notes)) rmSync(notes, { recursive: true, force: true })
  const prompts = task.prompts ?? [task.prompt]
  process.stdout.write(`\n== ${task.id}: ${prompts[0].slice(0, 70)}...\n`)
  const results = []
  for (const text of prompts) { results.push(await runTask(text, task.conversation)); if (prompts.length > 1) await sleep(PAUSE) }
  const r = results[results.length - 1]
  const checks = await task.check(r, results)
  // Every round feeds the training-data tracker: a task that failed any check is recorded as "bad" with the failed rules as the note.
  const failedNames = checks.filter((c) => !c.pass).map((c) => c.name)
  await fetch(`${API}/api/v1/runs/${r.runId}/feedback`, { method: 'POST', headers, body: JSON.stringify({ rating: failedNames.length ? 'bad' : 'good', note: failedNames.join('; ').slice(0, 480) }) }).catch(() => {})
  for (const c of checks) { console.log(`${c.pass ? 'PASS' : 'FAIL'}  ${c.name}${c.detail ? '  [' + c.detail + ']' : ''}`); if (!c.pass) failures++ }
  console.log(`      ${r.ms} ms, tools: ${r.calls.map((c) => c.tool + (c.ok ? '' : '!')).join(' ') || 'none'}`)
  console.log(`      reply: ${r.markdown.replace(/\s+/g, ' ').slice(0, 220)}`)
  report.push({ id: task.id, checks, reply: r.markdown, calls: r.calls, ms: r.ms })
  await sleep(PAUSE)
}
writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 2))
console.log(`\n${failures === 0 ? 'ALL CHECKS PASSED' : failures + ' CHECK(S) FAILED'}  (report: ${join(OUT, 'report.json')})`)
process.exit(failures === 0 ? 0 : 1)
