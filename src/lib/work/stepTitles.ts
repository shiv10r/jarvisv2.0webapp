// Plain-language step titles and the preview lines for an approval card. Pure: the same input always gives the same text.

const TITLES: Record<string, string> = {
  'fs.list': 'Listing the files',
  'fs.read': 'Reading a file',
  'fs.search': 'Searching the files',
  'docs.search': 'Searching the documents',
  'fs.write': 'Writing a file',
  'code.test': 'Running the tests',
}

/** "Listing the files" for fs.list; a calm generic title for tools without one; outside tools are labelled as outside. */
export function stepTitle(tool: string): string {
  if (Object.hasOwn(TITLES, tool)) return TITLES[tool] // never an inherited name such as "constructor"
  if (tool.startsWith('mcp.')) return `Using an outside tool (${tool.split('.').slice(1, 2).join('')})`
  return 'Working on it'
}

export type PreviewLine = { kind: 'path' | 'add' | 'plain'; text: string }

/**
 * What the approval card shows in its mono box. A write shows the file and the new text as added lines ("+ ..."), so the person sees what
 * will change before approving. Anything else shows its arguments as readable JSON. Never throws, never returns more than 40 lines.
 */
export function previewLines(tool: string | undefined, args: string | undefined): PreviewLine[] {
  if (!args) return []
  let parsed: unknown
  try { parsed = JSON.parse(args) } catch { return clip([{ kind: 'plain', text: args }]) }
  const o = parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {}
  if (tool === 'fs.write' && typeof o.path === 'string' && typeof o.content === 'string') {
    const content = o.content.length > MAX_CHARS ? o.content.slice(0, MAX_CHARS) : o.content // never split a huge payload
    const lines: PreviewLine[] = [{ kind: 'path', text: plainText(o.path) }, ...content.split('\n').map((t): PreviewLine => ({ kind: 'add', text: plainText(t) }))]
    if (content.length < o.content.length) lines.push({ kind: 'plain', text: `... ${o.content.length - content.length} more characters (${o.content.length} in all)` })
    return clip(lines)
  }
  const json = JSON.stringify(parsed, null, 2) ?? ''
  return clip((json.length > MAX_CHARS ? json.slice(0, MAX_CHARS) : json).split('\n').map((t): PreviewLine => ({ kind: 'plain', text: plainText(t) })))
}

const MAX_CHARS = 4000
const MAX_LINE = 200

/** Control characters and the invisible direction-changing characters can make a path or line look like something it is not; they are removed, and one line is cut at 200 characters. */
// eslint-disable-next-line no-control-regex
const HIDDEN = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩﻿]/g
const plainText = (s: string): string => {
  const t = s.replace(/\r/g, '').replace(HIDDEN, '')
  return t.length > MAX_LINE ? `${t.slice(0, MAX_LINE)}...` : t
}

function clip(lines: PreviewLine[]): PreviewLine[] {
  return lines.length <= 40 ? lines : [...lines.slice(0, 40), { kind: 'plain', text: `... ${lines.length - 40} more lines` }]
}

/** One sentence in first person for the approval card, from the tool and its arguments. */
export function approvalSentence(tool: string | undefined, args: string | undefined): string {
  if (tool === 'fs.write') {
    try {
      const path = (JSON.parse(args ?? '{}') as { path?: unknown }).path
      const shown = typeof path === 'string' ? plainText(path) : ''
      if (shown.length > 0 && shown.length < 120 && !shown.includes('\n')) return `I would like to write the file ${shown}.`
    } catch { /* fall through */ }
    return 'I would like to write a file.'
  }
  if (tool === 'code.test') {
    try {
      const a = JSON.parse(args ?? '{}') as { kind?: unknown }
      const what = a.kind === 'dotnet_test' ? 'dotnet test' : a.kind === 'npm_test' ? 'npm test' : a.kind === 'node_test' ? 'node --test' : ''
      if (what) return `I would like to run the project's tests (${what}). This runs the project's own scripts on your computer, not in a sandbox.`
    } catch { /* fall through */ }
    return `I would like to run the project's tests. This runs the project's own scripts on your computer, not in a sandbox.`
  }
  if (tool === 'workflow.plan') return 'I would like to build this in steps. Please check the plan first.'
  if (tool?.startsWith('mcp.')) return 'I would like to use a tool from an outside server. Please check what I am sending.'
  return 'I would like to do one thing that changes something. Please check it first.'
}
