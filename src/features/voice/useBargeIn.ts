import { useCallback, useEffect } from 'react'

export function useBargeIn(onBargeIn: () => void): () => void {
  const request = useCallback(() => onBargeIn(), [onBargeIn])

  useEffect(() => {
    const handler = () => onBargeIn()
    window.addEventListener('jarvis:barge-in', handler)
    return () => window.removeEventListener('jarvis:barge-in', handler)
  }, [onBargeIn])

  return request
}
