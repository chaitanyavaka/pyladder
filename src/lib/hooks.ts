import { useEffect, useState, useSyncExternalStore } from 'react'

export type Route = { name: 'home' } | { name: 'question'; id: string } | { name: 'track'; id: string }

function parse(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  if (parts[0] === 'q' && parts[1]) return { name: 'question', id: decodeURIComponent(parts[1]) }
  if (parts[0] === 'track' && parts[1]) return { name: 'track', id: decodeURIComponent(parts[1]) }
  return { name: 'home' }
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(
    (fn) => {
      window.addEventListener('hashchange', fn)
      return () => window.removeEventListener('hashchange', fn)
    },
    () => window.location.hash,
  )
  return parse(hash)
}

export const go = {
  home: () => (window.location.hash = '#/'),
  question: (id: string) => (window.location.hash = `#/q/${encodeURIComponent(id)}`),
  track: (id: string) => (window.location.hash = `#/track/${encodeURIComponent(id)}`),
}

export type Theme = 'dark' | 'light'

export function useTheme(): [Theme, (t: Theme) => void] {
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.dataset.theme as Theme) || 'dark')
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('pyladder:theme', theme)
    } catch {
      /* ignore */
    }
  }, [theme])
  return [theme, setTheme]
}

export function useMedia(query: string) {
  return useSyncExternalStore(
    (fn) => {
      const m = window.matchMedia(query)
      m.addEventListener('change', fn)
      return () => m.removeEventListener('change', fn)
    },
    () => window.matchMedia(query).matches,
  )
}
