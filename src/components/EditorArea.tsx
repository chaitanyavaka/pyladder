import Editor, { type BeforeMount, type OnMount } from '@monaco-editor/react'
import confetti from 'canvas-confetti'
import { useEffect, useRef, useState } from 'react'
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels'
import { XP, moduleSolved, nextInTrack } from '../lib/curriculum'
import { pyRepr } from '../lib/format'
import { go, type Theme } from '../lib/hooks'
import { progress, savedCode } from '../lib/progress'
import { runner } from '../lib/runner'
import type { Located, RunReport, TestCase } from '../types'
import { Bolt, Check, ChevronRight, Lock, Minus, Play, Plus, Reset, Send, Sparkle, Spinner, Stop, Terminal, Trophy, X } from './Icons'

type Kind = 'run' | 'submit'
interface Outcome {
  kind: Kind
  tests: TestCase[]
  report: RunReport
  ms: number
}

const defineThemes: BeforeMount = (monaco) => {
  monaco.editor.defineTheme('pyladder-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '6b7a99', fontStyle: 'italic' },
      { token: 'keyword', foreground: 'c792ea' },
      { token: 'string', foreground: 'c3e88d' },
      { token: 'number', foreground: 'f78c6c' },
      { token: 'identifier', foreground: 'e6e9f2' },
    ],
    colors: {
      'editor.background': '#0d1220',
      'editor.lineHighlightBackground': '#151c2e',
      'editorLineNumber.foreground': '#3c4763',
      'editorLineNumber.activeForeground': '#9aa6c2',
      'editorCursor.foreground': '#ffd43b',
      'editor.selectionBackground': '#2a3a63',
      'editorIndentGuide.background1': '#1b2336',
      'editorGutter.background': '#0d1220',
    },
  })
  monaco.editor.defineTheme('pyladder-light', {
    base: 'vs',
    inherit: true,
    rules: [{ token: 'comment', foreground: '8a94a8', fontStyle: 'italic' }],
    colors: {
      'editor.background': '#ffffff',
      'editor.lineHighlightBackground': '#f3f6fc',
      'editorLineNumber.foreground': '#c0c7d6',
      'editorCursor.foreground': '#2f6bff',
    },
  })
}

function verdict(o: Outcome) {
  const r = o.report
  if (r.timedOut) return { tone: 'bad', title: 'Time Limit Exceeded', sub: 'Your code ran too long. Look for a loop that never ends, or an input() waiting for data that the test does not give.' }
  if (r.crashed) return { tone: 'bad', title: 'Stopped', sub: r.crashed }
  if (r.syntaxError) return { tone: 'bad', title: 'Syntax Error', sub: 'Python could not read your code. Check the line shown below.' }
  const passed = r.results.filter((x) => x.passed).length
  const total = r.results.length
  if (passed === total) {
    return o.kind === 'submit'
      ? { tone: 'good', title: 'Accepted', sub: `All ${total} tests passed in ${o.ms} ms.` }
      : { tone: 'good', title: 'Examples passed', sub: `${passed}/${total} example tests passed. Submit to record your progress.` }
  }
  const firstBad = r.results.find((x) => !x.passed)
  return {
    tone: 'bad',
    title: firstBad?.error ? 'Runtime Error' : 'Wrong Answer',
    sub: `${passed}/${total} tests passed.`,
  }
}

function inputView(t: TestCase, loc: Located) {
  const q = loc.question
  if (q.mode === 'stdout') return t.input ? t.input : '(no input)'
  if (q.mode === 'function') return `${q.function}(${(t.args ?? []).map(pyRepr).join(', ')})`
  return t.code ?? ''
}

export default function EditorArea({ loc, theme, narrow }: { loc: Located; theme: Theme; narrow: boolean }) {
  const q = loc.question
  const [code, setCode] = useState(() => savedCode.get(q.id) ?? q.starter)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [busy, setBusy] = useState<Kind | 'play' | null>(null)
  const [tab, setTab] = useState<'cases' | 'result' | 'play'>('cases')
  const [caseIdx, setCaseIdx] = useState(0)
  const [fontSize, setFontSize] = useState(() => Number(localStorage.getItem('pyladder:font') || 14))
  const [stdin, setStdin] = useState(() => (q.mode === 'stdout' ? q.tests.find((t) => !t.hidden)?.input ?? '' : ''))
  const [play, setPlay] = useState<{ stdout: string; error: string | null; note?: string } | null>(null)
  const [reward, setReward] = useState<{ xp: number; lesson?: string; module?: string } | null>(null)
  const next = nextInTrack(loc)
  const visible = q.tests.filter((t) => !t.hidden)
  const hiddenCount = q.tests.length - visible.length

  // Save code as you type.
  useEffect(() => {
    const t = window.setTimeout(() => savedCode.set(q.id, code), 300)
    return () => window.clearTimeout(t)
  }, [code, q.id])

  useEffect(() => {
    localStorage.setItem('pyladder:font', String(fontSize))
  }, [fontSize])

  async function run(kind: Kind) {
    if (busy) return
    setBusy(kind)
    setTab('result')
    const tests = kind === 'run' ? visible : q.tests
    if (kind === 'submit') progress.addAttempt(q.id)
    const t0 = performance.now()
    const report = await runner.runTests(q, code, tests)
    const o: Outcome = { kind, tests, report, ms: Math.round(performance.now() - t0) }
    setOutcome(o)
    const bad = report.results.findIndex((r) => !r.passed)
    setCaseIdx(bad === -1 ? 0 : bad)
    setBusy(null)
    const allPassed = !report.timedOut && !report.crashed && report.results.length > 0 && report.results.every((r) => r.passed)
    if (kind === 'submit' && allPassed) {
      const first = !progress.get().solved[q.id]
      progress.markSolved(q.id)
      if (first) {
        const p = progress.get()
        const lessonQs = loc.module.questions.filter((x) => x.topic === loc.lesson.id)
        const lessonDone = lessonQs.length > 0 && lessonQs.every((x) => p.solved[x.id])
        const moduleDone = moduleSolved(loc.module, p) === loc.module.questions.length
        setReward({ xp: XP[q.difficulty] ?? 10, lesson: lessonDone ? loc.lesson.title : undefined, module: moduleDone ? loc.module.title : undefined })
        const big = moduleDone || lessonDone
        confetti({ particleCount: big ? 220 : 110, spread: big ? 110 : 75, origin: { x: 0.75, y: 0.75 }, colors: ['#3b7bff', '#ffd43b', '#22c55e', '#ffffff'] })
        if (moduleDone) window.setTimeout(() => confetti({ particleCount: 160, spread: 120, origin: { x: 0.5, y: 0.4 } }), 350)
      }
    }
  }

  async function runPlayground() {
    if (busy) return
    setBusy('play')
    setTab('play')
    const r = await runner.runPlayground(code, stdin, q.packages)
    setPlay({
      stdout: r.stdout,
      error: r.error,
      note: r.timedOut ? 'Stopped: your code ran for more than 8 seconds.' : r.crashed,
    })
    setBusy(null)
  }

  const runRef = useRef(run)
  const submitRef = useRef(() => run('submit'))
  runRef.current = run
  submitRef.current = () => run('submit')

  const onMount: OnMount = (editor, monaco) => {
    editor.addAction({
      id: 'pyladder-run',
      label: 'Run example tests',
      keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter],
      run: () => void runRef.current('run'),
    })
    editor.addAction({
      id: 'pyladder-submit',
      label: 'Submit',
      keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter],
      run: () => void submitRef.current(),
    })
    if (window.innerWidth > 900) editor.focus()
  }

  const v = outcome ? verdict(outcome) : null
  const accepted = outcome?.kind === 'submit' && v?.tone === 'good'
  const selected = outcome?.report.results[caseIdx]
  const selectedTest = outcome?.tests[caseIdx]

  return (
    <div className="pane editor-pane">
      <PanelGroup direction="vertical" autoSaveId={narrow ? undefined : 'pyladder-editor'}>
        <Panel defaultSize={62} minSize={25}>
          <div className="editor-wrap">
            <div className="pane-head editor-head">
              <span className="file-tab"><span className="py-dot" /> main.py</span>
              <div className="editor-tools">
                <button className="icon-btn" onClick={() => setFontSize((f) => Math.max(11, f - 1))} aria-label="Smaller font" title="Smaller font"><Minus size={14} /></button>
                <span className="font-size">{fontSize}px</span>
                <button className="icon-btn" onClick={() => setFontSize((f) => Math.min(22, f + 1))} aria-label="Larger font" title="Larger font"><Plus size={14} /></button>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    if (code === q.starter || window.confirm('Replace your code with the starter code?')) {
                      setCode(q.starter)
                      savedCode.clear(q.id)
                    }
                  }}
                  title="Reset to starter code"
                >
                  <Reset size={13} /> Reset
                </button>
              </div>
            </div>
            <div className="editor-host">
              <Editor
                language="python"
                value={code}
                onChange={(val) => setCode(val ?? '')}
                theme={theme === 'dark' ? 'pyladder-dark' : 'pyladder-light'}
                beforeMount={defineThemes}
                onMount={onMount}
                loading={<div className="editor-loading"><Spinner /> Loading editor…</div>}
                options={{
                  fontSize,
                  fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
                  fontLigatures: true,
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  padding: { top: 14, bottom: 14 },
                  tabSize: 4,
                  insertSpaces: true,
                  automaticLayout: true,
                  renderLineHighlight: 'all',
                  smoothScrolling: true,
                  cursorBlinking: 'smooth',
                  cursorSmoothCaretAnimation: 'on',
                  bracketPairColorization: { enabled: true },
                  guides: { indentation: true, bracketPairs: false },
                  wordWrap: 'on',
                  scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10 },
                  stickyScroll: { enabled: false },
                }}
              />
            </div>
          </div>
        </Panel>
        <PanelResizeHandle className="resize-handle horizontal" />
        <Panel defaultSize={38} minSize={14}>
          <div className="console">
            <div className="pane-head console-head">
              <div className="tabs" role="tablist">
                <button role="tab" aria-selected={tab === 'cases'} className={tab === 'cases' ? 'active' : ''} onClick={() => setTab('cases')}>
                  <Check size={13} /> Test cases
                </button>
                <button role="tab" aria-selected={tab === 'result'} className={tab === 'result' ? 'active' : ''} onClick={() => setTab('result')}>
                  {v && <span className={`tone-dot ${v.tone}`} />} Result
                </button>
                <button role="tab" aria-selected={tab === 'play'} className={tab === 'play' ? 'active' : ''} onClick={() => setTab('play')}>
                  <Terminal size={13} /> Playground
                </button>
              </div>
            </div>

            <div className="console-body">
              {tab === 'cases' && (
                <div className="cases">
                  <p className="muted small">
                    <b>Run</b> checks the sample tests. <b>Submit</b>{hiddenCount > 0
                      ? ` also runs ${hiddenCount} hidden ${hiddenCount === 1 ? 'test' : 'tests'}.`
                      : ' records progress when your output passes.'}
                  </p>
                  {visible.map((t, i) => (
                    <div className="case-static" key={i}>
                      <span className="io-label">Sample {i + 1}{t.label ? ` · ${t.label}` : ''}</span>
                      <pre>{inputView(t, loc)}</pre>
                      {q.mode !== 'assert' && (
                        <>
                          <span className="io-label">Expected</span>
                          <pre>{q.mode === 'stdout' ? t.output : pyRepr(t.expected)}</pre>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {tab === 'result' && (
                <div className="result">
                  {busy === 'run' || busy === 'submit' ? (
                    <div className="running"><Spinner size={18} /> {busy === 'submit' ? 'Running all tests…' : 'Running examples…'}</div>
                  ) : !outcome || !v ? (
                    <div className="empty-console">
                      <Play size={18} />
                      <p>Press <kbd>Run</kbd> or <kbd>Ctrl</kbd>+<kbd>Enter</kbd> to test your code.</p>
                    </div>
                  ) : (
                    <>
                      {accepted ? (
                        <div className="accepted">
                          <div className="accepted-main">
                            <span className="accepted-icon"><Trophy size={20} /></span>
                            <div>
                              <h3>Accepted {reward && <span className="xp-gain"><Bolt size={12} /> +{reward.xp} XP</span>}</h3>
                              <p>{v.sub}</p>
                              {reward?.module ? (
                                <p className="milestone"><Sparkle size={13} /> Module complete: <b>{reward.module}</b>. The next module is unlocked.</p>
                              ) : reward?.lesson ? (
                                <p className="milestone"><Sparkle size={13} /> Topic mastered: <b>{reward.lesson}</b></p>
                              ) : null}
                            </div>
                          </div>
                          <div className="accepted-actions">
                            {next ? (
                              <button className="btn btn-success" onClick={() => go.question(next.question.id)}>
                                Next: {next.question.title} <ChevronRight size={14} />
                              </button>
                            ) : (
                              <button className="btn btn-success" onClick={go.home}>
                                Track complete! Back to home <ChevronRight size={14} />
                              </button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className={`verdict ${v.tone}`}>
                          <h3>{v.title}</h3>
                          <p>{v.sub}</p>
                        </div>
                      )}

                      {outcome.report.results.length > 0 && (
                        <>
                          <div className="case-pills" role="tablist">
                            {outcome.report.results.map((r, i) => {
                              const hidden = outcome.tests[i]?.hidden
                              return (
                                <button key={i} role="tab" aria-selected={i === caseIdx} className={`case-pill ${r.passed ? 'pass' : 'fail'}${i === caseIdx ? ' active' : ''}`} onClick={() => setCaseIdx(i)}>
                                  {r.passed ? <Check size={12} /> : <X size={12} />}
                                  {hidden ? <><Lock size={10} /> Hidden {i + 1}</> : `Case ${i + 1}`}
                                </button>
                              )
                            })}
                          </div>
                          {selected && selectedTest && (
                            selectedTest.hidden ? (
                              <div className="case-detail">
                                <p className="muted">
                                  {selected.passed
                                    ? 'This hidden test passed.'
                                    : 'This hidden test failed. Its input is kept secret, like in a real judge. Think about edge cases: empty input, zero, negative numbers, one item, duplicates, very large values.'}
                                </p>
                                {selected.error && !selected.passed && <pre className="err">{selected.error.split('\n').slice(-1)[0]}</pre>}
                              </div>
                            ) : (
                              <div className="case-detail">
                                <span className="io-label">{q.mode === 'assert' ? 'Check' : 'Input'}</span>
                                <pre>{q.mode === 'stdout' ? (selected.input || '(no input)') : selected.input}</pre>
                                {selected.error ? (
                                  <>
                                    <span className="io-label err-label">Error</span>
                                    <pre className="err">{selected.error}</pre>
                                  </>
                                ) : q.mode !== 'assert' ? (
                                  <div className="compare">
                                    <div>
                                      <span className="io-label">Your output</span>
                                      <pre className={selected.passed ? 'ok' : 'bad'}>{selected.got === '' ? '(nothing printed)' : selected.got}</pre>
                                    </div>
                                    <div>
                                      <span className="io-label">Expected</span>
                                      <pre>{selected.expected}</pre>
                                    </div>
                                  </div>
                                ) : (
                                  <pre className="ok">Check passed</pre>
                                )}
                                {selected.stdout && (
                                  <>
                                    <span className="io-label">Printed</span>
                                    <pre>{selected.stdout}</pre>
                                  </>
                                )}
                              </div>
                            )
                          )}
                        </>
                      )}
                      {outcome.report.syntaxError && outcome.report.results.length === 0 && <pre className="err">{outcome.report.syntaxError}</pre>}
                    </>
                  )}
                </div>
              )}

              {tab === 'play' && (
                <div className="playground">
                  <p className="muted small">Run your code freely, with your own input. Nothing is graded here.</p>
                  <label className="io-label" htmlFor="stdin">Input (what input() reads, one line per call)</label>
                  <textarea id="stdin" value={stdin} onChange={(e) => setStdin(e.target.value)} rows={3} spellCheck={false} />
                  <button className="btn btn-soft btn-sm" onClick={runPlayground} disabled={!!busy}>
                    {busy === 'play' ? <Spinner /> : <Terminal size={13} />} Run code
                  </button>
                  {play && (
                    <>
                      <span className="io-label">Output</span>
                      <pre>{play.stdout || '(nothing printed)'}</pre>
                      {play.error && <pre className="err">{play.error}</pre>}
                      {play.note && <pre className="err">{play.note}</pre>}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </Panel>
      </PanelGroup>

      <div className="action-bar">
        <span className="kbd-hint">
          <kbd>Ctrl</kbd>+<kbd>Enter</kbd> run · <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Enter</kbd> submit
        </span>
        {busy && (
          <button className="btn btn-ghost" onClick={() => runner.stop()}>
            <Stop size={12} /> Stop
          </button>
        )}
        <button className="btn btn-secondary" onClick={() => run('run')} disabled={!!busy}>
          {busy === 'run' ? <Spinner /> : <Play size={12} />} Run
        </button>
        <button className="btn btn-primary" onClick={() => run('submit')} disabled={!!busy}>
          {busy === 'submit' ? <Spinner /> : <Send size={14} />} Submit
        </button>
      </div>
    </div>
  )
}
