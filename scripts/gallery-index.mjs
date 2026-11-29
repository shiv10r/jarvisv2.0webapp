import { readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, basename } from 'node:path'

const args = process.argv.slice(2)
let dir = 'e2e/gallery'
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === '--dir' && args[i + 1]) {
    dir = args[i + 1]
    i += 1
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function parseName(name) {
  const match = /^(.+)__(.+)__(.+)\.png$/.exec(name)
  if (!match) return null
  return { name, screen: match[1], device: match[2], theme: match[3] }
}

let entries = []
try {
  entries = readdirSync(dir)
} catch {
  entries = []
}

const shots = entries
  .filter((name) => name.endsWith('.png'))
  .map(parseName)
  .filter(Boolean)
  .sort((a, b) => {
    if (a.screen !== b.screen) return a.screen.localeCompare(b.screen)
    if (a.device !== b.device) return a.device.localeCompare(b.device)
    if (a.theme !== b.theme) return a.theme.localeCompare(b.theme)
    return a.name.localeCompare(b.name)
  })

const byScreen = new Map()
for (const shot of shots) {
  const list = byScreen.get(shot.screen) || []
  list.push(shot)
  byScreen.set(shot.screen, list)
}

function renderTable(screen, items) {
  const rows = items
    .map((item) => {
      const safeName = escapeHtml(item.name)
      const safeDevice = escapeHtml(item.device)
      const safeTheme = escapeHtml(item.theme)
      return `<tr><td>${safeDevice}</td><td>${safeTheme}</td><td><img src="${safeName}" alt="${safeName}"></td><td>${safeName}</td></tr>`
    })
    .join('\n')
  return `<section><h2>${escapeHtml(screen)}</h2><table><thead><tr><th>Device</th><th>Theme</th><th>Screenshot</th><th>File</th></tr></thead><tbody>\n${rows}\n</tbody></table></section>`
}

let body
if (shots.length === 0) {
  body = '<p>No screenshots yet</p>'
} else {
  body = Array.from(byScreen.entries())
    .map(([screen, items]) => renderTable(screen, items))
    .join('\n')
}

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Gallery</title>
</head>
<body>
  <h1>Gallery</h1>
  ${body}
</body>
</html>
`

mkdirSync(dir, { recursive: true })
writeFileSync(join(dir, 'index.html'), html, 'utf8')
