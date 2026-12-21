import { useSyncExternalStore } from 'react'

/** Everything a learner has done, kept in this browser's localStorage. */
export interface Progress {
  solved: Record<string, number> // question id -> time solved
  attempts: Record<string, number> // question id -> submits
  failedSubmits: Record<string, number>
  hintsShown: Record<string, number>
  reviewDue: Record<string, number>
  last?: string // last opened question id
}

const KEY = 'pyladder:progress:v1'
const CODE_PREFIX = 'pyladder:code:'
const REVIEW_PREFIX = 'pyladder:review-code:'
const day = 24 * 60 * 60 * 1000
export const firstReviewDelay = 3 * day
const repeatReviewDelay = 7 * day

function emptyProgress(): Progress {
  return { solved: {}, attempts: {}, failedSubmits: {}, hintsShown: {}, reviewDue: {} }
}

const inMemoryDrafts = new Map<string, string>()

function draftKey(id: string, review: boolean) {
  return (review ? REVIEW_PREFIX : CODE_PREFIX) + id
}

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...emptyProgress(), ...JSON.parse(raw) }
  } catch {
    /* ignore broken storage */
  }
  return emptyProgress()
}

export interface SavedDraft {
  id: string
  code: string
  review: boolean
}

let state: Progress = load()
const listeners = new Set<() => void>()

function commit(next: Progress) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* storage full or disabled: keep in memory */
  }
  listeners.forEach((fn) => fn())
}

window.addEventListener('storage', (e) => {
  if (e.key === KEY) {
    state = load()
    listeners.forEach((fn) => fn())
  }
})

export const progress = {
  get: () => state,
  subscribe(fn: () => void) {
    listeners.add(fn)
    return () => {
      listeners.delete(fn)
    }
  },
  markSolved(id: string) {
    if (state.solved[id]) return
    const now = Date.now()
    const reviewDue = state.reviewDue[id]
      ? { ...state.reviewDue, [id]: now + firstReviewDelay }
      : state.reviewDue
    commit({ ...state, reviewDue, solved: { ...state.solved, [id]: now } })
  },
  recordSubmit(id: string, passed: boolean) {
    const attempts = (state.attempts[id] ?? 0) + 1
    const previousFailures = state.failedSubmits[id] ?? 0
    const failures = passed ? previousFailures : previousFailures + 1
    const reviewDue = failures >= 2 && !state.reviewDue[id]
      ? { ...state.reviewDue, [id]: Date.now() + firstReviewDelay }
      : state.reviewDue
    commit({
      ...state,
      reviewDue,
      failedSubmits: { ...state.failedSubmits, [id]: failures },
      attempts: { ...state.attempts, [id]: attempts },
    })
  },
  completeReview(id: string) {
    commit({ ...state, reviewDue: { ...state.reviewDue, [id]: Date.now() + repeatReviewDelay } })
  },
  showHint(id: string, count: number) {
    commit({ ...state, hintsShown: { ...state.hintsShown, [id]: count } })
  },
  setLast(id: string) {
    if (state.last !== id) commit({ ...state, last: id })
  },
  restore(next: Progress, drafts: SavedDraft[]) {
    // Keep the old values until the entire backup fits in browser storage.
    const previous: [string, string | null][] = []
    try {
      for (const draft of drafts) {
        const key = draftKey(draft.id, draft.review)
        const oldCode = localStorage.getItem(key)
        localStorage.setItem(key, draft.code)
        previous.push([key, oldCode])
      }
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      for (const [key, code] of previous.reverse()) {
        if (code === null) localStorage.removeItem(key)
        else localStorage.setItem(key, code)
      }
      throw new Error('The browser could not save the backup. Check available storage and try again.')
    }
    for (const [key] of previous) inMemoryDrafts.delete(key)
    state = next
    listeners.forEach((fn) => fn())
  },
  reset() {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(CODE_PREFIX) || k.startsWith(REVIEW_PREFIX))
      .forEach((k) => localStorage.removeItem(k))
    inMemoryDrafts.clear()
    commit(emptyProgress())
  },
}

export function useProgress(): Progress {
  return useSyncExternalStore(progress.subscribe, progress.get)
}

export const savedCode = {
  get(id: string, review = false) {
    const key = draftKey(id, review)
    try {
      return inMemoryDrafts.get(key) ?? localStorage.getItem(key)
    } catch {
      return inMemoryDrafts.get(key) ?? null
    }
  },
  set(id: string, code: string, review = false) {
    const key = draftKey(id, review)
    try {
      localStorage.setItem(key, code)
      inMemoryDrafts.delete(key)
    } catch {
      inMemoryDrafts.set(key, code)
    }
  },
  clear(id: string, review = false) {
    const key = draftKey(id, review)
    inMemoryDrafts.delete(key)
    try {
      localStorage.removeItem(key)
    } catch {
      /* Storage is unavailable. */
    }
  },
}
