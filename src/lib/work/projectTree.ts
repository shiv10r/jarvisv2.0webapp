// Pure helpers for the project view: the file tree as rows, the page to preview, the label of a file. The same input always gives the same answer.

export type Entry = { path: string; kind: 'file' | 'dir'; size?: number }
export type Row = { path: string; name: string; depth: number; kind: 'file' | 'dir' }

/** The flat list from the server (folders first inside each folder) as indented rows, hiding the contents of folders the person closed. */
export function treeRows(entries: readonly Entry[], closed: ReadonlySet<string> = new Set()): Row[] {
  const rows: Row[] = []
  for (const e of entries) {
    const parts = e.path.split('/')
    if (parts.some((_, i) => i < parts.length - 1 && closed.has(parts.slice(0, i + 1).join('/')))) continue
    rows.push({ path: e.path, name: parts[parts.length - 1], depth: parts.length - 1, kind: e.kind })
  }
  return rows
}

const WEB_PAGE = /\.html?$/i

/** The page the preview should show for a selected file: the file itself if it is a page, else the index.html next to it, else the first root or nested index.html. */
export function previewFor(selected: string | null, entries: readonly Entry[]): string | null {
  const files = entries.filter((e) => e.kind === 'file').map((e) => e.path)
  if (selected && WEB_PAGE.test(selected)) return selected
  if (selected) {
    const dir = selected.includes('/') ? selected.slice(0, selected.lastIndexOf('/') + 1) : ''
    if (files.includes(dir + 'index.html')) return dir + 'index.html'
  }
  return files.find((f) => f === 'index.html') ?? files.find((f) => /(^|\/)index\.html?$/i.test(f)) ?? files.find((f) => WEB_PAGE.test(f)) ?? null
}

/** The file to open first: a page if there is one (that is what the person built), else the first file. */
export function firstFile(entries: readonly Entry[]): string | null {
  const files = entries.filter((e) => e.kind === 'file').map((e) => e.path)
  return previewFor(null, entries) ?? files[0] ?? null
}

const LABELS: Record<string, string> = { html: 'Web page', htm: 'Web page', js: 'Script', mjs: 'Script', jsx: 'Script', ts: 'TypeScript', tsx: 'TypeScript', css: 'Styles', json: 'Data', md: 'Notes', txt: 'Text', svg: 'Image', csv: 'Data' }

/** A short plain label for a file from its last extension; a dotfile or no extension is just "File". */
export function fileLabel(path: string): string {
  const name = path.split('/').pop() ?? ''
  const dot = name.lastIndexOf('.')
  return dot > 0 ? (LABELS[name.slice(dot + 1).toLowerCase()] ?? 'File') : 'File'
}

/** Lines of a file for the code view, each with its number; a very long file is cut for display only. */
export function codeLines(text: string, max = 2000): Array<{ n: number; text: string }> {
  const all = text.replace(/\r\n/g, '\n').split('\n')
  return all.slice(0, max).map((t, i) => ({ n: i + 1, text: t }))
}
