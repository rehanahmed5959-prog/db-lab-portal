import { useCallback, useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'
const subs = new Set<() => void>()
const get = (): Theme => (document.documentElement.classList.contains('dark') ? 'dark' : 'light')

export function useTheme() {
  const theme = useSyncExternalStore(
    (cb) => {
      subs.add(cb)
      return () => subs.delete(cb)
    },
    get,
  )
  const toggle = useCallback(() => {
    const next = get() === 'dark' ? 'light' : 'dark'
    document.documentElement.classList.toggle('dark', next === 'dark')
    localStorage.setItem('dblab.theme', next)
    subs.forEach((s) => s())
  }, [])
  return { theme, toggle }
}
