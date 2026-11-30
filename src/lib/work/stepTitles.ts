// Plain-language step titles and the preview lines for an approval card. Pure: the same input always gives the same text.

const TITLES: Record<string, string> = {
  'fs.list': 'Listing the files',
  'fs.read': 'Reading a file',
  'fs.search': 'Searching the files',
  'docs.search': 'Searching the documents',
  'fs.write': 'Writing a file',
}

/** "Listing the files" for fs.list; a calm generic title for tools without one; outside tools are labelled as outside. */
export function stepTitle(tool: string): string {
  if (TITLES[tool]) return TITLES[tool]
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
    return clip([{ kind: 'path', text: o.path }, ...o.content.split('\n').map((t): PreviewLine => ({ kind: 'add', text: t }))])
  }
  return clip(JSON.stringify(parsed, null, 2).split('\n').map((t): PreviewLine => ({ kind: 'plain', text: t })))
}

function clip(lines: PreviewLine[]): PreviewLine[] {
  return lines.length <= 40 ? lines : [...lines.slice(0, 40), { kind: 'plain', text: `... ${lines.length - 40} more lines` }]
}

/** One sentence in first person for the approval card, from the tool and its arguments. */
export function approvalSentence(tool: string | undefined, args: string | undefined): string {
  if (tool === 'fs.write') {
    try {
      const path = (JSON.parse(args ?? '{}') as { path?: unknown }).path
      if (typeof path === 'string' && path.length > 0 && path.length < 120) return `I would like to write the file ${path}.`
    } catch { /* fall through */ }
    return 'I would like to write a file.'
  }
  if (tool?.startsWith('mcp.')) return 'I would like to use a tool from an outside server. Please check what I am sending.'
  return 'I would like to do one thing that changes something. Please check it first.'
}
