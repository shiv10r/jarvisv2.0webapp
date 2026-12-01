import ReactMarkdown, { type Components } from 'react-markdown'

function safeHref(value?: string): string | undefined {
  if (!value) return undefined
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' || url.protocol === 'http:' || url.protocol === 'mailto:') return url.href
  } catch {
    return undefined
  }
  return undefined
}

const components: Components = {
  a({ node: _node, href, children, ...props }) {
    return (
      <a {...props} href={safeHref(href)} rel="noopener noreferrer">
        {children}
      </a>
    )
  },
  img({ node: _node, src, alt }) {
    const href = safeHref(src)
    if (!href) return <span>{alt ?? ''}</span>
    return (
      <a href={href} rel="noopener noreferrer">
        {alt ?? ''}
      </a>
    )
  },
}

export function SafeMarkdown({ source }: { source: string }) {
  return <ReactMarkdown components={components}>{source}</ReactMarkdown>
}
