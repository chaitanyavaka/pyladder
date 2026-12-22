import { locate } from './curriculum'
import { summarizeExecution, type ExecutionMetrics } from './executionMetrics'
import type { RunReport } from '../types'

export interface InterviewResult {
  status: 'Passed' | 'Wrong answer' | 'Syntax error' | 'Runtime error' | 'Time limit exceeded'
  passed: number
  total: number
  attempts: number
  metrics?: ExecutionMetrics
}

export interface InterviewRound {
  ids: string[]
  index: number
  finished: boolean
  drafts: Record<string, string>
  results: Record<string, InterviewResult>
}

const storageKey = 'pyladder:interview:v1'
const roundSize = 3

// These prompts describe inputs, outputs and constraints without naming the approach.
const pool = [
  'two-sum', 'product-except-self',
  'three-sum',
  'longest-unique-substring', 'min-subarray-sum',
  'daily-temperatures',
  'first-last-position', 'min-eating-speed',
  'graph-build-ready', 'graph-courier-distance',
  'min-meeting-rooms',
  'coin-change',
  'edit-distance', 'knapsack-01',
].flatMap((id) => {
  const loc = locate(id)
  return loc?.track.id === 'dsa' ? [loc] : []
})

export function startInterview(previous: string[] = []): InterviewRound {
  const modules = new Set<string>()
  const ids: string[] = []
  const unseen = pool.filter(({ question }) => !previous.includes(question.id))
  for (const candidates of [unseen, pool]) {
    const remaining = [...candidates]
    while (remaining.length && ids.length < roundSize) {
      const [loc] = remaining.splice(Math.floor(Math.random() * remaining.length), 1)
      if (modules.has(loc.module.id)) continue
      modules.add(loc.module.id)
      ids.push(loc.question.id)
    }
  }
  return { ids, index: 0, finished: false, drafts: {}, results: {} }
}

export function loadInterview(): InterviewRound | null {
  try {
    const raw = sessionStorage.getItem(storageKey)
    if (!raw) return null
    const saved = JSON.parse(raw) as InterviewRound
    if (
      saved.ids.length !== roundSize || new Set(saved.ids).size !== roundSize ||
      !saved.ids.every((id) => pool.some(({ question }) => question.id === id)) ||
      !Number.isInteger(saved.index) || saved.index < 0 || saved.index >= saved.ids.length ||
      typeof saved.finished !== 'boolean' || !saved.drafts || !saved.results
    ) return null
    return saved
  } catch {
    return null
  }
}

export function saveInterview(round: InterviewRound) {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(round))
  } catch {
    // The round can continue in memory if storage is unavailable.
  }
}

export function interviewResult(report: RunReport, total: number, attempts: number): InterviewResult {
  const passed = report.results.filter((test) => test.passed).length
  let status: InterviewResult['status'] = 'Wrong answer'
  if (report.timedOut) status = 'Time limit exceeded'
  else if (report.syntaxError) status = 'Syntax error'
  else if (report.results.some((test) => test.error)) status = 'Runtime error'
  else if (total > 0 && passed === total) status = 'Passed'
  return { status, passed, total, attempts, metrics: summarizeExecution(report.results) }
}

export function interviewStatement(statement: string) {
  // Reasoning prompts are part of the guided curriculum and can suggest a pattern.
  return statement.split(/\n\s*\*\*Before you code\.\*\*/)[0].trim()
}
