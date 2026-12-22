import { useEffect, useState, useSyncExternalStore } from 'react'
import type { LessonAddress } from '../types'

export type Route =
  | { name: 'home' }
  | { name: 'review' }
  | { name: 'interview' }
  | { name: 'progress' }
  | { name: 'question'; id: string; review: boolean; showCode: boolean }
  | { name: 'track'; id: string; lesson?: LessonAddress; from?: ChallengeLink }

export interface ChallengeLink {
  id: string
  review?: boolean
  showCode?: boolean
}

export function challengeHref({ id, review, showCode }: ChallengeLink) {
  const params = new URLSearchParams()
  if (review) params.set('review', '1')
  if (showCode) params.set('view', 'code')
  return '#/q/' + encodeURIComponent(id) + (params.size ? '?' + params : '')
}

export function lessonHref({ trackId, moduleId, lessonId }: LessonAddress, from?: ChallengeLink) {
  const path = '#/track/' + [trackId, moduleId, lessonId].map(encodeURIComponent).join('/')
  if (!from) return path
  const params = new URLSearchParams({ from: from.id })
  if (from.review) params.set('review', '1')
  return path + '?' + params
}

function parse(hash: string): Route {
  const [path, query] = hash.split('?', 2)
  const params = new URLSearchParams(query)
  const review = params.get('review') === '1'
  let parts: string[]
  try {
    parts = path.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent)
  } catch {
    return { name: 'home' }
  }
  const [page, id, moduleId, lessonId] = parts
  if (page === 'review') return { name: 'review' }
  if (page === 'interview') return { name: 'interview' }
  if (page === 'progress') return { name: 'progress' }
  if (page === 'q' && id) return { name: 'question', id, review, showCode: params.get('view') === 'code' }
  if (page === 'track' && id) {
    const lesson = moduleId && lessonId ? { trackId: id, moduleId, lessonId } : undefined
    const fromId = params.get('from')
    return { name: 'track', id, lesson, from: lesson && fromId ? { id: fromId, review } : undefined }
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
