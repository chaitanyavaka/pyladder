import type { Question, RunReport, TestCase } from '../types'

const BASE_TEST_TIMEOUT_MS = 4_000
const PER_TEST_ALLOWANCE_MS = 1_500
const PLAYGROUND_TIMEOUT_MS = 8_000

export type RunnerState =
  | { status: 'loading'; text: string }
  | { status: 'ready'; python: string }
  | { status: 'busy'; text: string; python: string }
  | { status: 'error'; text: string }

type Listener = (state: RunnerState) => void

interface TestJob {
  mode: Question['mode']
  code: string
  tests: TestCase[]
  profile?: boolean
  function?: string
  compare: string
  setup?: string
  providedNode?: Question['providedNode']
}

interface ExecutionRequest {
  code: string
  packages: string[]
}

type WorkerRequest = ExecutionRequest & (
  | { kind: 'tests'; job: TestJob }
  | { kind: 'playground'; stdin: string; providedNode?: Question['providedNode'] }
)

interface PlaygroundOutput {
  stdout: string
  error: string | null
}

export interface PlaygroundResult extends PlaygroundOutput {
  timedOut?: boolean
  crashed?: string
}

type WorkerResponse =
  | { type: 'ready'; python: string }
  | { type: 'load-error'; error: string }
  | ({ id: number } & (
      | { type: 'status'; text: string }
      | { type: 'started' }
      | { type: 'test-result'; result: RunReport }
      | { type: 'playground-result'; result: PlaygroundOutput }
      | { type: 'error'; error: string }
    ))

type ExecutionResult =
  | { type: 'test-result'; result: RunReport }
  | { type: 'playground-result'; result: PlaygroundOutput }
  | { type: 'timeout' }
  | { type: 'failure'; message: string }

interface PendingExecution {
  id: number
  resolve: (result: ExecutionResult) => void
  timeoutMs: number
  timer?: number
}

/** Runs one Python job at a time in a replaceable worker. */
class PythonRunner {
  private worker: Worker | undefined
  private state: RunnerState = { status: 'loading', text: 'Starting Python…' }
  private readonly listeners = new Set<Listener>()
  private pending: PendingExecution | undefined
  private nextId = 1
  private pythonVersion = ''

  constructor() {
    this.startWorker()
  }

  subscribe(listener: Listener) {
    this.listeners.add(listener)
    listener(this.state)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private setState(state: RunnerState) {
    this.state = state
    this.listeners.forEach((listener) => listener(state))
  }

  private startWorker() {
    this.worker?.terminate()
    this.worker = undefined
    this.pythonVersion = ''
    this.setState({ status: 'loading', text: 'Starting Python…' })

    try {
      const worker = new Worker(new URL('py-worker.js?v=3', document.baseURI), { type: 'module' })
      this.worker = worker
      worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
        if (this.worker === worker) this.handleMessage(event.data)
      }
      worker.onerror = (event) => {
        if (this.worker === worker) this.handleWorkerError(event.message || 'Python worker failed.')
      }
      worker.onmessageerror = () => {
        if (this.worker === worker) this.handleWorkerError('The Python worker sent an unreadable reply.')
      }
    } catch (error) {
      this.handleWorkerError(error instanceof Error ? error.message : 'Python worker failed to start.')
    }
  }

  private handleMessage(message: WorkerResponse) {
    if (message.type === 'ready') {
      this.pythonVersion = message.python
      if (this.pending) this.setRunning()
      else this.setState({ status: 'ready', python: this.pythonVersion })
      return
    }
    if (message.type === 'load-error') {
      this.handleWorkerError('Could not load Python: ' + message.error + '. Check your internet connection and reload.')
      return
    }

    const pending = this.pending
    if (!pending || pending.id !== message.id) return

    switch (message.type) {
      case 'status':
        this.setRunning(message.text)
        break
      case 'started':
        this.setRunning()
        // Loading Pyodide and optional packages is outside the code execution limit.
        window.clearTimeout(pending.timer)
        pending.timer = window.setTimeout(() => {
          if (this.pending !== pending) return
          this.finish({ type: 'timeout' })
          this.startWorker()
        }, pending.timeoutMs)
        break
      case 'error':
        this.finish({ type: 'failure', message: message.error })
        this.setState({ status: 'ready', python: this.pythonVersion })
        break
      case 'test-result':
      case 'playground-result':
        this.finish(message)
        this.setState({ status: 'ready', python: this.pythonVersion })
        break
    }
  }

  private setRunning(text = 'Running…') {
    this.setState({ status: 'busy', text, python: this.pythonVersion })
  }

  private handleWorkerError(message: string) {
    this.worker?.terminate()
    this.worker = undefined
    this.finish({ type: 'failure', message })
    this.setState({ status: 'error', text: message })
  }

  private finish(result: ExecutionResult) {
    const pending = this.pending
    if (!pending) return
    this.pending = undefined
    window.clearTimeout(pending.timer)
    pending.resolve(result)
  }

  stop() {
    if (!this.pending) return
    this.finish({ type: 'failure', message: 'Stopped.' })
    this.startWorker()
  }

  private execute(request: WorkerRequest, timeoutMs: number): Promise<ExecutionResult> {
    if (this.pending) this.stop()
    const worker = this.worker
    if (!worker) {
      const message = this.state.status === 'error' ? this.state.text : 'Python is unavailable.'
      return Promise.resolve({ type: 'failure', message })
    }

    const id = this.nextId++
    return new Promise((resolve) => {
      this.pending = { id, resolve, timeoutMs }
      if (this.state.status === 'ready') this.setRunning()
      try {
        worker.postMessage({ ...request, id })
      } catch (error) {
        this.handleWorkerError(error instanceof Error ? error.message : 'Could not send code to Python.')
      }
    })
  }

  async runTests(question: Question, code: string, tests: TestCase[], profile = false): Promise<RunReport> {
    const result = await this.execute({
      kind: 'tests',
      code,
      packages: question.packages ?? [],
      job: {
        mode: question.mode,
        code,
        tests,
        profile,
        function: question.function,
        compare: question.compare ?? 'exact',
        setup: question.setup,
        providedNode: question.providedNode,
      },
    }, BASE_TEST_TIMEOUT_MS + tests.length * PER_TEST_ALLOWANCE_MS)

    if (result.type === 'test-result') return result.result
    if (result.type === 'timeout') return { results: [], syntaxError: null, timedOut: true }
    const message = result.type === 'failure' ? result.message : 'Unexpected response from Python.'
    return { results: [], syntaxError: null, crashed: message }
  }

  async runPlayground(code: string, stdin: string, packages: string[] = [], providedNode?: Question['providedNode']): Promise<PlaygroundResult> {
    const result = await this.execute({ kind: 'playground', code, stdin, packages, providedNode }, PLAYGROUND_TIMEOUT_MS)

    if (result.type === 'playground-result') return result.result
    if (result.type === 'timeout') return { stdout: '', error: null, timedOut: true }
    const message = result.type === 'failure' ? result.message : 'Unexpected response from Python.'
    return { stdout: '', error: null, crashed: message }
  }
}

export const runner = new PythonRunner()
