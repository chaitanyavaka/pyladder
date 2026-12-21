import type { Question, RunReport, TestCase } from '../types'

export type RunnerState =
  | { status: 'loading'; text: string }
  | { status: 'ready'; python: string }
  | { status: 'busy'; text: string; python: string }
  | { status: 'error'; text: string }

type Listener = (s: RunnerState) => void

interface Pending {
  id: number
  resolve: (value: unknown) => void
  timeoutMs: number
  timer?: number
}

export interface PlaygroundResult {
  stdout: string
  error: string | null
  timedOut?: boolean
  crashed?: string
}

/** Owns the Pyodide Web Worker: loads it, runs jobs, kills it on timeouts. */
class PythonRunner {
  private worker: Worker | null = null
  private state: RunnerState = { status: 'loading', text: 'Starting Python…' }
  private listeners = new Set<Listener>()
  private pending: Pending | null = null
  private nextId = 1
  private python = ''

  constructor() {
    this.spawn()
  }

  subscribe(fn: Listener) {
    this.listeners.add(fn)
    fn(this.state)
    return () => {
      this.listeners.delete(fn)
    }
  }

  private set(s: RunnerState) {
    this.state = s
    this.listeners.forEach((fn) => fn(s))
  }

  private spawn() {
    this.set({ status: 'loading', text: 'Starting Python…' })
    const worker = new Worker(new URL('py-worker.js', document.baseURI), { type: 'module' })
    this.worker = worker
    worker.onmessage = (e) => this.onMessage(e.data)
    worker.onerror = (e) => this.set({ status: 'error', text: e.message || 'Python failed to start' })
  }

  private onMessage(msg: any) {
    switch (msg.type) {
      case 'ready':
        this.python = msg.python
        this.set(this.pending ? { status: 'busy', text: 'Running…', python: this.python } : { status: 'ready', python: msg.python })
        break
      case 'load-error':
        this.set({ status: 'error', text: `Could not load Python: ${msg.error}. Check your internet connection and reload.` })
        this.failPending(`Python could not load: ${msg.error}`)
        break
      case 'status':
        this.set({ status: 'busy', text: msg.text, python: this.python })
        break
      case 'started':
        if (this.pending && this.pending.id === msg.id) {
          this.set({ status: 'busy', text: 'Running…', python: this.python })
          const p = this.pending
          p.timer = window.setTimeout(() => this.onTimeout(p), p.timeoutMs)
        }
        break
      case 'result':
      case 'error':
        if (this.pending && this.pending.id === msg.id) {
          const p = this.pending
          window.clearTimeout(p.timer)
          this.pending = null
          this.set({ status: 'ready', python: this.python })
          p.resolve(msg.type === 'result' ? msg.result : { crashed: msg.error })
        }
        break
    }
  }

  private onTimeout(p: Pending) {
    if (this.pending !== p) return
    this.pending = null
    this.worker?.terminate()
    p.resolve({ timedOut: true })
    this.spawn()
  }

  private failPending(text: string) {
    if (!this.pending) return
    const p = this.pending
    this.pending = null
    p.resolve({ crashed: text })
  }

  /** Stop whatever is running right now. */
  stop() {
    if (!this.pending) return
    const p = this.pending
    window.clearTimeout(p.timer)
    this.pending = null
    this.worker?.terminate()
    p.resolve({ crashed: 'Stopped.' })
    this.spawn()
  }

  private send(message: Record<string, unknown>, timeoutMs: number): Promise<unknown> {
    if (this.pending) this.stop()
    const id = this.nextId++
    return new Promise((resolve) => {
      this.pending = { id, resolve, timeoutMs }
      if (this.state.status === 'ready') this.set({ status: 'busy', text: 'Running…', python: this.python })
      this.worker!.postMessage({ ...message, id })
    })
  }

  async runTests(question: Question, code: string, tests: TestCase[]): Promise<RunReport> {
    const timeoutMs = 4000 + tests.length * 1500
    const raw = (await this.send(
      {
        kind: 'tests',
        code,
        packages: question.packages ?? [],
        job: {
          mode: question.mode,
          code,
          tests,
          function: question.function,
          compare: question.compare ?? 'exact',
          setup: question.setup,
        },
      },
      timeoutMs,
    )) as any
    if (raw.timedOut || raw.crashed) {
      return { results: [], syntaxError: null, timedOut: raw.timedOut, crashed: raw.crashed }
    }
    return raw as RunReport
  }

  async runPlayground(code: string, stdin: string, packages: string[] = []): Promise<PlaygroundResult> {
    const raw = (await this.send({ kind: 'playground', code, stdin, packages }, 8000)) as any
    if (raw.timedOut || raw.crashed) return { stdout: '', error: null, ...raw }
    return raw
  }
}

export const runner = new PythonRunner()
