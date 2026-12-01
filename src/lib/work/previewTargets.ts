// Which pages Jarvis built or changed, so the screen can offer to open them. Pure: the same tool list always gives the same answer.

export type WriteLike = { tool: string; phase: string; summary?: string }

const PAGE = /\.html?$/i
const WEB_FILE = /\.(html?|js|mjs|css)$/i

/**
 * Pages to offer after a run: a written page itself, and for a written script or stylesheet the index.html in the same folder (changing app.js changes that page).
 * Index pages come first, no duplicates, never a path that could leave the preview folder.
 */
export function previewTargets(tools: readonly WriteLike[]): string[] {
  const found: string[] = []
  const add = (p: string) => { if (!found.includes(p)) found.push(p) }
  for (const t of tools) {
    if (t.tool !== 'fs.write' || t.phase !== 'done' || !t.summary) continue
    const m = /bytes to ([^\r\n]+)/.exec(t.summary)
    const path = m?.[1]?.trim().replace(/\\/g, '/')
    if (!path || !WEB_FILE.test(path)) continue
    if (path.startsWith('/') || path.split('/').some((s) => s === '..' || s === '')) continue
    if (PAGE.test(path)) add(path)
    else add(path.includes('/') ? path.slice(0, path.lastIndexOf('/') + 1) + 'index.html' : 'index.html')
  }
  return found.sort((a, b) => Number(/(^|\/)index\.html?$/i.test(b)) - Number(/(^|\/)index\.html?$/i.test(a))).slice(0, 5)
}

/** The address of a built page on the API's local preview route; each path segment is encoded. */
export function previewUrl(baseUrl: string, path: string): string {
  return `${baseUrl.replace(/\/+$/, '')}/preview/${path.split('/').map(encodeURIComponent).join('/')}`
}
