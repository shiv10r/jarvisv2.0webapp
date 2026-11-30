// Real-browser check of conversation memory: a follow-up remembers, and "New chat" forgets.
//   node scripts/e2e-memory.mjs      needs the web app on :5173 and the API on :5080
import { chromium } from '@playwright/test'

process.env.PLAYWRIGHT_BROWSERS_PATH ??= 'C:/Users/ADMIN/Codebase/jarvisv2.0/.cache/playwright'
const url = process.env.WEB_URL ?? 'http://localhost:5173'
let failed = 0
const check = (name, ok, extra = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? ': ' + extra : ''}`); if (!ok) failed++ }

const browser = await chromium.launch()
const page = await (await browser.newContext({ viewport: { width: 393, height: 852 } })).newPage()
await page.goto(url, { waitUntil: 'networkidle' })

// Sends a question and returns the answer text once it is a NEW answer (different from the one on screen before) and the run is over.
async function ask(text) {
  const before = (await page.$('[data-role="answer"]')) ? await page.innerText('[data-role="answer"]') : ''
  await page.fill('input[name="prompt"]', text)
  await page.click('button[type="submit"]')
  await page.waitForFunction(
    (prev) => {
      const a = document.querySelector('[data-role="answer"]')
      return !!a && a.innerText !== prev && !document.querySelector('[data-role="stop"]')
    },
    before, { timeout: 15000 },
  )
  await page.waitForTimeout(300)
  return page.innerText('[data-role="answer"]')
}

await ask('list the files')
const remembered = await ask('what did I just ask?')
check('a follow-up in the same chat remembers the earlier question', /you asked: list the files/i.test(remembered), remembered.slice(0, 80))

await page.click('[data-role="new-chat"]')
check('New chat clears the screen', (await page.$('[data-role="answer"]')) === null)
const forgot = await ask('what did I just ask?')
check('after New chat the assistant has forgotten', !/you asked/i.test(forgot), forgot.slice(0, 60))

await browser.close()
console.log(failed ? `${failed} check(s) failed` : 'all checks passed')
process.exit(failed ? 1 : 0)
