import { useSyncExternalStore } from 'react'

/** Everything a learner has done, kept in this browser's localStorage. */
export interface Progress {
  solved: Record<string, number> // question id -> time solved
  attempts: Record<string, number> // question id -> submits
  hintsShown: Record<string, number>
  last?: string // last opened question id
}

const KEY = 'pyladder:progress:v1'
const CODE_PREFIX = 'pyladder:code:'

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { solved: {}, attempts: {}, hintsShown: {}, ...JSON.parse(raw) }
  } catch {
    /* ignore broken storage */
  }
  return { solved: {}, attempts: {}, hintsShown: {} }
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
    commit({ ...state, solved: { ...state.solved, [id]: Date.now() } })
  },
  addAttempt(id: string) {
    commit({ ...state, attempts: { ...state.attempts, [id]: (state.attempts[id] ?? 0) + 1 } })
  },
  showHint(id: string, count: number) {
    commit({ ...state, hintsShown: { ...state.hintsShown, [id]: count } })
  },
  setLast(id: string) {
    if (state.last !== id) commit({ ...state, last: id })
  },
  reset() {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(CODE_PREFIX))
      .forEach((k) => localStorage.removeItem(k))
    commit({ solved: {}, attempts: {}, hintsShown: {} })
  },
}

export function useProgress(): Progress {
  return useSyncExternalStore(progress.subscribe, progress.get)
}

export const savedCode = {
  get: (id: string) => localStorage.getItem(CODE_PREFIX + id),
  set: (id: string, code: string) => {
    try {
      localStorage.setItem(CODE_PREFIX + id, code)
    } catch {
      /* ignore */
    }
  },
  clear: (id: string) => localStorage.removeItem(CODE_PREFIX + id),
}
