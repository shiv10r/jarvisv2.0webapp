import styles from './PageNav.module.css'

export type Page = 'talk' | 'project' | 'history' | 'settings'

export type PageNavProps = {
  page: Page
  onChange: (page: Page) => void
}

const LABELS: Record<Exclude<Page, 'talk'>, string> = { project: 'Project', history: 'History', settings: 'Settings' }

/** History and Settings switches in the header. Tapping the open page goes back to talk; the open one is marked for screen readers. */
export function PageNav({ page, onChange }: PageNavProps) {
  return (
    <>
      {(Object.keys(LABELS) as Array<keyof typeof LABELS>).map((key) => {
        const open = page === key
        return (
          <button
            key={key}
            type="button"
            className={styles.item}
            aria-current={open ? 'page' : undefined}
            onClick={() => onChange(open ? 'talk' : key)}
          >{open ? 'Back to talk' : LABELS[key]}</button>
        )
      })}
    </>
  )
}
