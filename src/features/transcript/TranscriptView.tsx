import { useId, useState } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import styles from './TranscriptView.module.css'

export type Turn = {
  id?: string
  role?: 'user' | 'jarvis'
  text?: string
  spoken?: string
  markdown?: string
}

const markdownComponents: Components = {
  a({ node: _node, ...props }) {
    return <a {...props} rel="noopener noreferrer" />
  },
}

function MarkdownDetail({ markdown }: { markdown: string }) {
  const [expanded, setExpanded] = useState(false)
  const panelId = useId()

  return (
    <div className={styles.detail}>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={expanded}
        aria-controls={expanded ? panelId : undefined}
        onClick={() => setExpanded((value) => !value)}
      >
        {expanded ? 'Hide detail' : 'Show detail'}
      </button>
      {expanded ? (
        <div id={panelId} className={styles.markdown}>
          <ReactMarkdown components={markdownComponents}>{markdown}</ReactMarkdown>
        </div>
      ) : null}
    </div>
  )
}

export function TranscriptView({ turns }: { turns: Turn[] }) {
  return (
    <ol className={styles.view} aria-label="Conversation transcript">
      {turns.map((turn, index) => {
        const isJarvis = turn.role === 'jarvis' || turn.spoken !== undefined

        return (
          <li
            key={turn.id ?? index}
            className={`${styles.turn} ${isJarvis ? styles.jarvis : styles.user}`}
            data-role={isJarvis ? 'jarvis' : 'user'}
          >
            {isJarvis ? (
              <>
                <p className={styles.spoken}>{turn.spoken}</p>
                {turn.markdown ? <MarkdownDetail markdown={turn.markdown} /> : null}
              </>
            ) : (
              <p className={styles.text}>{turn.text}</p>
            )}
          </li>
        )
      })}
    </ol>
  )
}
