import { useEffect, useState } from 'react'
import { runner, type RunnerState } from '../lib/runner'
import type { Topics } from '../types'
import { Brain, Code, Play, Reset, Sigma, Sparkle, Spinner } from './Icons'

const groups: { key: keyof Topics; label: string; icon: JSX.Element }[] = [
  { key: 'syntax', label: 'Syntax', icon: <Code size={13} /> },
  { key: 'math', label: 'Math', icon: <Sigma size={13} /> },
  { key: 'concepts', label: 'Concepts', icon: <Brain size={13} /> },
]

export function TopicGroups({ topics }: { topics: Topics }) {
  return (
    <>
      {groups.map((g) =>
        topics[g.key]?.length ? (
          <div className={`topic-group tg-${g.key}`} key={g.key}>
            <span className="tg-label">{g.icon} {g.label}</span>
            <ul className="chips">
              {topics[g.key]!.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        ) : null,
      )}
    </>
  )
}

export function TryIt({ code }: { code: string }) {
  const [src, setSrc] = useState(code)
  const [out, setOut] = useState<{ text: string; error: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const [runtime, setRuntime] = useState<RunnerState>({ status: 'loading', text: 'Starting Python…' })
  useEffect(() => runner.subscribe(setRuntime), [])
  const ready = runtime.status === 'ready'
  const rows = Math.min(14, src.split('\n').length + 1)
  async function run() {
    if (busy || !ready) return
    setBusy(true)
    const r = await runner.runPlayground(src, '')
    setBusy(false)
    if (r.timedOut) setOut({ text: 'Stopped: ran too long.', error: true })
    else if (r.crashed) setOut({ text: r.crashed, error: true })
    else setOut({ text: (r.stdout || '') + (r.error ? (r.stdout ? '\n' : '') + r.error : '') || '(nothing printed)', error: !!r.error })
  }
  return (
    <div className="tryit">
      <div className="tryit-head">
        <span><Sparkle size={13} /> Try it</span>
        <div>
          {src !== code && (
            <button className="btn btn-ghost btn-sm" onClick={() => { setSrc(code); setOut(null) }}>
              <Reset size={12} /> Reset
            </button>
          )}
          <button className="btn btn-soft btn-sm" onClick={run} disabled={busy || !ready}>
            {busy ? <Spinner /> : <Play size={11} />} Run example
          </button>
        </div>
      </div>
      <p className="tryit-help">Edit the Python below, then run it to see what changes.</p>
      <textarea
        className="tryit-code"
        value={src}
        rows={rows}
        spellCheck={false}
        onChange={(e) => setSrc(e.target.value)}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault()
            run()
          }
        }}
        aria-label="Example code you can edit"
      />
      {runtime.status === 'loading' && <p className="tryit-help" role="status">Starting Python…</p>}
      {runtime.status === 'error' && <p className="tryit-help" role="status">{runtime.text}</p>}
      {out && <pre aria-live="polite" className={`tryit-out${out.error ? ' err' : ''}`}>{out.text}</pre>}
    </div>
  )
}
