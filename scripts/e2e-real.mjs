// End-to-end check of the real stack without a browser: the SignalR client package against the live API, plus the CORS rules a browser would apply.
//   node scripts/e2e-real.mjs [http://localhost:5080]      (start the API first; exits 0 when every check passes)
import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr'

const base = process.argv[2] ?? 'http://localhost:5080'
const origin = 'http://localhost:5173'
let failed = 0
const check = (name, ok, extra = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? ': ' + extra : ''}`); if (!ok) failed++ }

// 1. CORS: a browser first sends a preflight; the allowed origin must be answered, another origin must not.
const pre = await fetch(`${base}/api/v1/runs`, { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type,idempotency-key' } })
check('CORS preflight allows the web origin', pre.headers.get('access-control-allow-origin') === origin, `status ${pre.status}`)
const evil = await fetch(`${base}/api/v1/runs`, { method: 'OPTIONS', headers: { Origin: 'http://evil.example', 'Access-Control-Request-Method': 'POST' } })
check('CORS preflight refuses another origin', evil.headers.get('access-control-allow-origin') === null)

async function run(text, decide) {
  const res = await fetch(`${base}/api/v1/runs`, { method: 'POST', headers: { 'content-type': 'application/json', Origin: origin }, body: JSON.stringify({ mode: 'ask', input: { kind: 'text', text } }) })
  if (res.status !== 202) throw new Error(`create ${res.status}`)
  const { runId } = await res.json()
  const events = []
  const conn = new HubConnectionBuilder().withUrl(`${base}/hubs/agent`).configureLogging(LogLevel.Error).build()
  const done = new Promise((resolve) => {
    conn.on('event', (e) => {
      events.push(e)
      if (e.type === 'approval.requested' && decide) conn.invoke('Decide', runId, e.data.approvalId, e.data.nonce, decide)
      if (e.type === 'run.status' && ['succeeded', 'failed', 'cancelled'].includes(e.data.status)) resolve()
    })
  })
  await conn.start()
  await conn.invoke('JoinRun', runId, 0)
  await Promise.race([done, new Promise((_, rej) => setTimeout(() => rej(new Error('timed out')), 15000))])
  await conn.stop()
  return events
}
const final = (ev) => ev.find((e) => e.type === 'reply.final')?.data.markdown ?? ''

try {
  const list = await run('list the files')
  check('list files: tool ran and finished ok', list.some((e) => e.type === 'tool.call' && e.data.phase === 'finished' && e.data.ok === true))
  check('list files: answer names README.md and src/', final(list).includes('README.md') && final(list).includes('src/'), final(list).slice(0, 60).replace(/\n/g, ' | '))
  check('list files: run succeeded', list.at(-1)?.data.status === 'succeeded')
  check('events are numbered 1..n in order', list.every((e, i) => e.seq === i + 1))

  const read = await run('read README.md')
  check('read README.md: content returned', final(read).includes('Demo workspace'))

  const secret = await run('read .env')
  check('secret file: never returned', !JSON.stringify(secret).includes('API_KEY') || !JSON.stringify(secret).match(/API_KEY\s*=/))

  const escape = await run('read ../../package.json')
  check('path outside the workspace: refused', escape.some((e) => e.type === 'tool.call' && e.data.ok === false) && !JSON.stringify(escape).includes('"name"'))

  const help = await run('tell me a joke')
  check('unsupported request: offline help text', final(help).includes('without a model key'))
} catch (e) {
  check('run completed', false, String(e.message))
}
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed')
process.exit(failed ? 1 : 0)
