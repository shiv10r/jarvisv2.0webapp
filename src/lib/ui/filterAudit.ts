type AuditEntry = { at: string; decision: string; tool: string }
type FilterAuditOptions = { decision?: string; tool?: string; limit?: number }
type SortableEntry = { entry: AuditEntry; time: number; order: number }

export function filterAudit(entries: AuditEntry[], opts?: FilterAuditOptions): AuditEntry[] {
  try {
    if (!Array.isArray(entries)) return []
    const options = opts !== null && typeof opts === 'object' ? opts : {}
    const decision = typeof options.decision === 'string' ? options.decision : undefined
    const tool = typeof options.tool === 'string' ? options.tool.toLowerCase() : undefined
    const requested = typeof options.limit === 'number' && Number.isFinite(options.limit) ? Math.floor(options.limit) : 100
    const limit = Math.max(0, Math.min(1000, requested))
    const sortable: SortableEntry[] = []
    for (let i = 0; i < entries.length; i++) {
      const item = entries[i]
      if (item === null || typeof item !== 'object') continue
      if (decision !== undefined && (typeof item.decision !== 'string' || item.decision !== decision)) continue
      if (tool !== undefined && (typeof item.tool !== 'string' || !item.tool.toLowerCase().includes(tool))) continue
      const at = typeof item.at === 'string' ? item.at : ''
      const parsed = Date.parse(at)
      sortable.push({ entry: item, time: Number.isNaN(parsed) ? -Infinity : parsed, order: i })
    }
    sortable.sort((a, b) => {
      if (a.time === b.time) return a.order - b.order
      if (a.time === -Infinity) return 1
      if (b.time === -Infinity) return -1
      return b.time - a.time
    })
    return sortable.slice(0, limit).map((item) => item.entry)
  } catch {
    return []
  }
}
