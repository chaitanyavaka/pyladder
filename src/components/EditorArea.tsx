import Editor, { type BeforeMount, type OnMount } from '@monaco-editor/react'
import confetti from 'canvas-confetti'
import { useEffect, useRef, useState } from 'react'
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels'
import { XP, moduleSolved, nextInTrack } from '../lib/curriculum'
import { formatSample } from '../lib/testPresentation'
import { go, type Theme } from '../lib/hooks'
import { progress, savedCode } from '../lib/progress'
import { runner } from '../lib/runner'
import ExecutionStats from './ExecutionStats'
import { summarizeExecution } from '../lib/executionMetrics'
import TestCaseDetails from './TestCaseDetails'
import type { Located, RunReport, TestCase } from '../types'
import { Bolt, Check, ChevronRight, Lock, Minus, Play, Plus, Reset, Send, Sparkle, Spinner, Stop, Terminal, Trophy, X } from './Icons'

type TestAction = 'run' | 'submit'
interface Outcome {
  kind: TestAction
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

function verdict(outcome: Outcome) {
  const report = outcome.report
  if (report.timedOut) return { tone: 'bad', title: 'Time Limit Exceeded', sub: 'Your code ran too long. Look for a loop that never ends, or an input() waiting for data that the test does not give.' }
  if (report.crashed) return { tone: 'bad', title: 'Stopped', sub: report.crashed }
  if (report.syntaxError) return { tone: 'bad', title: 'Syntax Error', sub: 'Python could not read your code. Check the line shown below.' }
  const passed = report.results.filter((x) => x.passed).length
  const total = report.results.length
  if (passed === total) {
    return outcome.kind === 'submit'
      ? { tone: 'good', title: 'Accepted', sub: `All ${total} tests passed in ${outcome.ms} ms.` }
      : { tone: 'good', title: 'Examples passed', sub: `${passed}/${total} example tests passed. Submit to record your progress.` }
  }
  const firstBad = report.results.find((x) => !x.passed)
  return {
    tone: 'bad',
    title: firstBad?.error ? 'Runtime Error' : 'Wrong Answer',
    sub: `${passed}/${total} tests passed.`,
  }
}

interface InterviewEditor {
  draft?: string
  onDraft: (value: string) => void
  onSubmit: (report: RunReport) => void
  onActivity: (busy: boolean) => void
}

export default function EditorArea({ loc, theme, narrow, review = false, interview }: {
  loc: Located
  theme: Theme
  narrow: boolean
  review?: boolean
  interview?: InterviewEditor
}) {
  const q = loc.question
  const [code, setCode] = useState(() => {
    const draft = interview ? interview.draft : savedCode.get(q.id, review)
    if (draft == null || draft.replace(/\r\n/g, '\n').trimEnd() === q.starter.trimEnd()) return ''
    return draft
  })
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [busy, setBusy] = useState<TestAction | 'play' | null>(null)
  const [tab, setTab] = useState<'edit' | 'cases' | 'result' | 'play'>(narrow ? 'edit' : 'cases')
  const mobileInput = useRef<HTMLTextAreaElement>(null)
  const [caseIdx, setCaseIdx] = useState(0)
  const [fontSize, setFontSize] = useState(() => Number(localStorage.getItem('pyladder:font') || 14))
  const [stdin, setStdin] = useState(() => (q.mode === 'stdout' ? q.tests.find((t) => !t.hidden)?.input ?? '' : ''))
  const [play, setPlay] = useState<{ stdout: string; error: string | null; note?: string } | null>(null)
  const [reward, setReward] = useState<{ xp: number; lesson?: string; module?: string } | null>(null)
  const next = nextInTrack(loc)
  const visible = q.tests.filter((t) => !t.hidden)
  const hiddenCount = q.tests.length - visible.length

  function updateCode(value: string) {
    setCode(value)
    if (interview) interview.onDraft(value)
    else savedCode.set(q.id, value, review)
  }

  useEffect(() => {
    localStorage.setItem('pyladder:font', String(fontSize))
  }, [fontSize])

  async function run(kind: TestAction) {
    if (busy) return
    setBusy(kind)
    interview?.onActivity(true)
    setTab('result')
    const tests = kind === 'run' ? visible : q.tests
    const t0 = performance.now()
    const report = await runner.runTests(q, code, tests, kind === 'submit' && loc.track.id === 'dsa')
    const o: Outcome = { kind, tests, report, ms: Math.round(performance.now() - t0) }
    setOutcome(o)
    const bad = report.results.findIndex((r) => !r.passed)
    setCaseIdx(bad === -1 ? 0 : bad)
    setBusy(null)
    interview?.onActivity(false)
    if (interview) {
      if (kind === 'submit' && !report.crashed) interview.onSubmit(report)
      return
    }
    const allPassed = !report.timedOut && !report.crashed && report.results.length > 0 && report.results.every((r) => r.passed)
    if (kind === 'submit' && !report.crashed && !review) progress.recordSubmit(q.id, allPassed)

    if (kind === 'submit' && allPassed && review) {
      progress.completeReview(q.id)
    }
    if (kind === 'submit' && allPassed && !review) {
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
    interview?.onActivity(true)
    setTab('play')
    const r = await runner.runPlayground(code, stdin, q.packages, q.providedNode)
    setPlay({
      stdout: r.stdout,
      error: r.error,
      note: r.timedOut ? 'Stopped: your code ran for more than 8 seconds.' : r.crashed,
    })
    setBusy(null)
    interview?.onActivity(false)
  }

  const runRef = useRef(run)
  runRef.current = run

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
      run: () => void runRef.current('submit'),
    })
    editor.focus()
  }

  const consoleTab = tab === 'edit' ? 'cases' : tab
  const showExecution = loc.track.id === 'dsa' && outcome?.kind === 'submit'
  const waitForFeedback = interview && outcome?.kind === 'submit'
  const v = outcome && !waitForFeedback ? verdict(outcome) : null
  const accepted = outcome?.kind === 'submit' && v?.tone === 'good'
  const selected = outcome?.report.results[caseIdx]
  const selectedTest = outcome?.tests[caseIdx]

  function resetCode() {
    if (code && !window.confirm('Clear your code?')) return
    setCode('')
    if (interview) interview.onDraft('')
    else savedCode.clear(q.id, review)
  }

  function indentSelection() {
    const input = mobileInput.current
    if (!input) return
    const start = input.selectionStart
    const end = input.selectionEnd
    const indent = '    '
    updateCode(code.slice(0, start) + indent + code.slice(start))
    input.focus()
    requestAnimationFrame(() => input.setSelectionRange(start + indent.length, end + indent.length))
  }

  const desktopEditor = (
    <div className="editor-wrap">
      <div className="pane-head editor-head">
        <span className="file-tab"><span className="py-dot" /> main.py</span>
        <div className="editor-tools">
          <button className="icon-btn" onClick={() => setFontSize((f) => Math.max(11, f - 1))} aria-label="Smaller font" title="Smaller font"><Minus size={14} /></button>
          <span className="font-size">{fontSize}px</span>
          <button className="icon-btn" onClick={() => setFontSize((f) => Math.min(22, f + 1))} aria-label="Larger font" title="Larger font"><Plus size={14} /></button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={resetCode}
            title="Clear editor"
          >
            <Reset size={13} /> Reset
          </button>
        </div>
      </div>
      <div className="editor-host">
        <Editor
          language="python"
          value={code}
          onChange={(val) => updateCode(val ?? '')}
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
  )

  const consoleTabs = (
    <div className="pane-head console-head">
      <div className="tabs" role="group" aria-label="Editor view">
        {narrow && (
          <button aria-pressed={tab === 'edit'} className={tab === 'edit' ? 'active' : ''} onClick={() => setTab('edit')}>
            Editor
          </button>
        )}
        <button aria-pressed={(tab === 'cases' || !narrow && tab === 'edit')} className={(tab === 'cases' || !narrow && tab === 'edit') ? 'active' : ''} onClick={() => setTab('cases')}>
          <Check size={13} /> Test cases
        </button>
        <button aria-pressed={consoleTab === 'result'} className={consoleTab === 'result' ? 'active' : ''} onClick={() => setTab('result')}>
          {v && <span className={`tone-dot ${v.tone}`} />} Result
        </button>
        <button aria-pressed={consoleTab === 'play'} className={consoleTab === 'play' ? 'active' : ''} onClick={() => setTab('play')}>
          <Terminal size={13} /> Playground
        </button>
      </div>
    </div>
  )

  const consoleBody = (
    <div className="console-body">
      {consoleTab === 'cases' && (
        <div className="cases">
          <p className="muted small">
            <b>Run</b> checks the sample tests. <b>Submit</b>{hiddenCount > 0
              ? ` also runs ${hiddenCount} hidden ${hiddenCount === 1 ? 'test' : 'tests'}.`
              : ' records progress when your output passes.'}
          </p>
          {visible.map((test, index) => {
            const sample = formatSample(q, test)
            return (
              <div className="case-static" key={index}>
                <span className="io-label">Sample {index + 1}{test.label ? ' · ' + test.label : ''}</span>
                <pre>{sample.input}</pre>
                {'expected' in sample && (
                  <>
                    <span className="io-label">Expected</span>
                    <pre>{sample.expected}</pre>
                  </>
                )}
              </div>
            )
          })}
        </div>
      )}

      {consoleTab === 'result' && (
        <div className="result">
          {busy === 'run' || busy === 'submit' ? (
            <div className="running"><Spinner size={18} /> {busy === 'submit' ? 'Running all tests…' : 'Running examples…'}</div>
          ) : waitForFeedback && outcome ? (
            <div className="verdict" role="status">
              <h3>{outcome.report.crashed ? 'Submission stopped' : 'Submission saved'}</h3>
              <p>{outcome.report.crashed ? outcome.report.crashed : 'Finish the round to see your results.'}</p>
            </div>
          ) : !outcome || !v ? (
            <div className="empty-console">
              <Play size={18} />
              <p>{narrow ? 'Tap Run to check your code.' : <>Press <kbd>Run</kbd> or <kbd>Ctrl</kbd>+<kbd>Enter</kbd> to test your code.</>}</p>
            </div>
          ) : (
            <>
              {accepted ? (
                <div className="accepted">
                  <div className="accepted-main">
                    <span className="accepted-icon"><Trophy size={20} /></span>
                    <div>
                      <h3>{review ? 'Review complete' : 'Accepted'} {reward && <span className="xp-gain"><Bolt size={12} /> +{reward.xp} XP</span>}</h3>
                      <p>{review ? 'All tests passed. Your next review is in one week.' : v.sub}</p>
                      {reward?.module ? (
                        <p className="milestone"><Sparkle size={13} /> Module complete: <b>{reward.module}</b>. The next module is unlocked.</p>
                      ) : reward?.lesson ? (
                        <p className="milestone"><Sparkle size={13} /> Topic mastered: <b>{reward.lesson}</b></p>
                      ) : null}
                    </div>
                  </div>
                  <div className="accepted-actions">
                    {review ? (
                      <a className="btn btn-success" href="#/review">Back to review queue</a>
                    ) : next ? (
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
                  <p>{interview && outcome.kind === 'run' && v.tone === 'good' ? 'Sample tests passed. Submit to check all tests.' : v.sub}</p>
                </div>
              )}

              {showExecution && <ExecutionStats metrics={summarizeExecution(outcome.report.results)} />}
              {outcome.report.results.length > 0 && (
                <>
                  <div className="case-pills" role="tablist">
                    {outcome.report.results.map((r, i) => {
                      const hidden = outcome.tests[i]?.hidden
                      return (
                        <button key={i} role="tab" aria-selected={i === caseIdx} className={`case-pill ${r.passed ? 'pass' : 'fail'}${i === caseIdx ? ' active' : ''}`} onClick={() => setCaseIdx(i)}>
                          {r.passed ? <Check size={12} /> : <X size={12} />}
                          {hidden ? <><Lock size={10} /> {outcome.tests[i].stress ? 'Stress test' : 'Hidden ' + (i + 1)}</> : `Case ${i + 1}`}
                        </button>
                      )
                    })}
                  </div>
                  {selected && selectedTest && (
                    <>
                      {showExecution && selected.runtimeMs !== undefined && (
                        <ExecutionStats caseOnly metrics={{ runtimeMs: selected.runtimeMs, peakPythonBytes: selected.peakPythonBytes }} />
                      )}
                      <TestCaseDetails mode={q.mode} result={selected} hidden={!!selectedTest.hidden} />
                    </>
                  )}
                </>
              )}
              {outcome.report.syntaxError && outcome.report.results.length === 0 && <pre className="err">{outcome.report.syntaxError}</pre>}
            </>
          )}
        </div>
      )}

      {consoleTab === 'play' && (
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
  )

  return (
    <div className={`pane editor-pane${narrow ? ' editor-pane-mobile' : ''}`}>
      {narrow ? (
        <>
          {consoleTabs}
          {tab === 'edit' ? (
            <div className="mobile-editor">
              <div className="mobile-editor-tools">
                <span className="file-tab"><span className="py-dot" /> main.py</span>
                <button className="btn btn-soft btn-sm" onClick={indentSelection}>Indent</button>
                <button className="btn btn-ghost btn-sm" onClick={resetCode}><Reset size={13} /> Reset</button>
              </div>
              <textarea
                ref={mobileInput}
                className="mobile-code-input"
                aria-label="Python code"
                value={code}
                onChange={(event) => updateCode(event.target.value)}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                autoComplete="off"
                wrap="off"
              />
            </div>
          ) : consoleBody}
        </>
      ) : (
        <PanelGroup direction="vertical" autoSaveId="pyladder-editor">
          <Panel defaultSize={62} minSize={25}>{desktopEditor}</Panel>
          <PanelResizeHandle className="resize-handle horizontal" />
          <Panel defaultSize={38} minSize={14}>
            <div className="console">
              {consoleTabs}
              {consoleBody}
            </div>
          </Panel>
        </PanelGroup>
      )}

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
