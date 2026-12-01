import { previewTargets, previewUrl, type WriteLike } from '../../lib/work/previewTargets'
import styles from './PreviewLinks.module.css'

export type PreviewLinksProps = { baseUrl: string; tools: readonly WriteLike[]; /** Opens the project view (files, code, live app). */ onOpenProject?: () => void }

/** "Your app is ready": one clear button per page Jarvis built, opening it in a new tab. Shows nothing until a page exists. */
export function PreviewLinks({ baseUrl, tools, onOpenProject }: PreviewLinksProps) {
  const targets = previewTargets(tools)
  if (targets.length === 0) return null
  return (
    <section className={styles.card} aria-label="What I built" data-role="preview">
      <p className={styles.title}>Your app is ready</p>
      <ul className={styles.list}>
        {targets.map((path) => (
          <li key={path}>
            <a className={styles.open} href={previewUrl(baseUrl, path)} target="_blank" rel="noopener noreferrer">Open {path}</a>
          </li>
        ))}
      </ul>
      {onOpenProject && <button type="button" className={styles.project} onClick={onOpenProject} data-role="open-project">See the files and code</button>}
    </section>
  )
}
