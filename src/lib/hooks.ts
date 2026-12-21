import { useEffect, useState, useSyncExternalStore } from 'react'
import type { LessonAddress } from '../types'

export type Route =
  | { name: 'home' }
  | { name: 'question'; id: string }
  | { name: 'track'; id: string; lesson?: LessonAddress }

export function lessonHref({ trackId, moduleId, lessonId }: LessonAddress) {
  return '#/track/' + [trackId, moduleId, lessonId].map(encodeURIComponent).join('/')
}

function parse(hash: string): Route {
  let parts: string[]
  try {
    parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent)
  } catch {
    return { name: 'home' }
  }
  const [page, id, moduleId, lessonId] = parts
  if (page === 'q' && id) return { name: 'question', id }
  if (page === 'track' && id) {
    const lesson = moduleId && lessonId ? { trackId: id, moduleId, lessonId } : undefined
    return { name: 'track', id, lesson }
  }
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
