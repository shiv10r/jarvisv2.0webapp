import styles from './ProjectsRail.module.css'

export type Project = {
  id: string
  title: string
  status?: string
}

export type ProjectsRailProps = {
  projects: Project[]
  onSelect: (id: string) => void
}

export function ProjectsRail({ projects, onSelect }: ProjectsRailProps) {
  return (
    <nav className={styles.rail} aria-label="Projects and runs">
      {projects.map((project) => (
        <button
          key={project.id}
          type="button"
          className={styles.item}
          data-project={project.id}
          onClick={() => onSelect(project.id)}
        >
          <span className={styles.title}>{project.title}</span>
          {project.status ? <span className={styles.status}>{project.status}</span> : null}
        </button>
      ))}
    </nav>
  )
}
