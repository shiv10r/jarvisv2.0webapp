import { useState } from 'react'
import { parseDiff, type DiffFile } from '../../lib/work/parseDiff'
import styles from './ChangesPanel.module.css'

export interface ChangesPanelProps {
  diff: string
}

function count(file: DiffFile, kind: 'add' | 'del'): number {
  return file.hunks.reduce((total, hunk) => total + hunk.lines.filter((line) => line.kind === kind).length, 0)
}

function FileBlock({ file }: { file: DiffFile }) {
  const [open, setOpen] = useState(true)
  const added = count(file, 'add')
  const removed = count(file, 'del')
  return (
    <section className={styles.file}>
      <button
        type="button"
        className={styles.header}
        aria-expanded={open}
        data-role="diff-file"
        onClick={() => setOpen((value) => !value)}
      >
        <span className={styles.name}>{file.file}</span>
        <span className={styles.counts}>
          <span className={styles.added}>+{added}</span>
          <span className={styles.removed}>-{removed}</span>
        </span>
      </button>
      {open ? (
        <div className={styles.hunks}>
          {file.hunks.map((hunk, hunkIndex) => (
            <div key={`${hunk.header}-${hunkIndex}`} className={styles.hunk}>
              <p className={styles.hunkHeader}>{hunk.header}</p>
              <div className={styles.lines}>
                {hunk.lines.map((line, lineIndex) => (
                  <div key={lineIndex} className={`${styles.line} ${styles[line.kind]}`}>
                    <span className={styles.marker} aria-hidden="true">
                      {line.kind === 'add' ? '+' : line.kind === 'del' ? '-' : ' '}
                    </span>
                    <span className={styles.text}>{line.text}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  )
}

export function ChangesPanel({ diff }: ChangesPanelProps) {
  const files = parseDiff(diff)
  if (files.length === 0) {
    return (
      <p className={styles.empty} data-role="changes-empty">
        No changes yet
      </p>
    )
  }
  return (
    <div className={styles.root} data-role="changes">
      {files.map((file) => (
        <FileBlock key={file.file} file={file} />
      ))}
    </div>
  )
}
