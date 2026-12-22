import type { TestResult } from '../types'

export interface ExecutionMetrics {
  runtimeMs: number
  peakPythonBytes?: number
}

export function summarizeExecution(tests: TestResult[]): ExecutionMetrics | undefined {
  const measured = tests.filter((test) => test.runtimeMs !== undefined)
  if (!measured.length) return undefined
  const peaks = measured.flatMap((test) => test.peakPythonBytes === undefined ? [] : [test.peakPythonBytes])
  return {
    runtimeMs: measured.reduce((total, test) => total + (test.runtimeMs ?? 0), 0),
    peakPythonBytes: peaks.length ? Math.max(...peaks) : undefined,
  }
}
