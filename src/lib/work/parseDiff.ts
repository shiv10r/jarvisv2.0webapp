export type DiffLineKind = 'add' | 'del' | 'ctx'

export type DiffLine = { kind: DiffLineKind; text: string }

export type DiffHunk = { header: string; lines: DiffLine[] }

export type DiffFile = { file: string; hunks: DiffHunk[] }

export function parseDiff(diff: string): DiffFile[] {
  const files: DiffFile[] = []
  let file: DiffFile | null = null
  let hunk: DiffHunk | null = null
  for (const line of diff.split('\n')) {
    if (line.startsWith('diff --git ')) {
      const match = /^diff --git a\/(.+?) b\/(.+)$/.exec(line)
      file = { file: match ? match[2] : line.slice('diff --git '.length), hunks: [] }
      files.push(file)
      hunk = null
      continue
    }
    if (!file) continue
    if (line.startsWith('@@')) {
      hunk = { header: line, lines: [] }
      file.hunks.push(hunk)
      continue
    }
    if (!hunk) continue
    if (line.startsWith('+++') || line.startsWith('---')) continue
    if (line.startsWith('+')) hunk.lines.push({ kind: 'add', text: line.slice(1) })
    else if (line.startsWith('-')) hunk.lines.push({ kind: 'del', text: line.slice(1) })
    else if (line.startsWith(' ')) hunk.lines.push({ kind: 'ctx', text: line.slice(1) })
  }
  return files
}
