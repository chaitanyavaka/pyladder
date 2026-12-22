import { useEffect, useRef, useState } from 'react'
import { locate } from '../lib/curriculum'
import { difficultyLabel, markdown } from '../lib/format'
import { useMedia, type Theme } from '../lib/hooks'
import { interviewResult, interviewStatement, loadInterview, saveInterview, startInterview, type InterviewRound } from '../lib/interview'
import type { Located } from '../types'
import ComplexityCheck from './ComplexityCheck'
import EditorArea from './EditorArea'
import ExecutionStats from './ExecutionStats'
import { ChevronLeft, ChevronRight, Play } from './Icons'
import { ChallengeExamples } from './ProblemPanel'
import WorkspaceLayout from './WorkspaceLayout'

function Feedback({ round, onNewRound }: { round: InterviewRound; onNewRound: () => void }) {
  const passed = round.ids.filter((id) => round.results[id]?.status === 'Passed').length
  return (
    <main className="study-page interview-feedback">
      <header>
        <h1>Interview feedback</h1>
        <p>{passed} of {round.ids.length} questions passed all tests.</p>
      </header>
      {round.ids.map((id, index) => {
        const loc = locate(id)
        if (!loc) return null
        const { question, lesson, module } = loc
        const result = round.results[id]
        return (
          <section className="study-card" key={id}>
            <h2>{index + 1}. {question.title}</h2>
            <p className="interview-result">{result
              ? result.status + ' · ' + result.passed + '/' + result.total + ' tests passed · ' + result.attempts + (result.attempts === 1 ? ' submission' : ' submissions')
              : 'No submission'}</p>
            {result && <ExecutionStats metrics={result.metrics} />}
            <p><strong>Topic</strong> {module.title} · {lesson.title}</p>
            {question.debrief && (
              <div className="statement" dangerouslySetInnerHTML={{ __html: markdown(question.debrief) }} />
            )}
            {question.hints.length > 0 && (
              <details>
                <summary>Hints</summary>
                <ol className="interview-hints">
                  {question.hints.map((hint, i) => (
                    <li key={i} dangerouslySetInnerHTML={{ __html: markdown(hint) }} />
                  ))}
                </ol>
              </details>
            )}
            <details>
              <summary>Reference solution</summary>
              <pre className="code-block">{question.solution}</pre>
            </details>
            {question.complexity && <ComplexityCheck id={id} complexity={question.complexity} />}
            {round.drafts[id] !== undefined && (
              <details>
                <summary>Your draft</summary>
                <pre className="code-block">{round.drafts[id]}</pre>
              </details>
            )}
          </section>
        )
      })}
      <button className="btn btn-primary" onClick={onNewRound}>Start another round</button>
    </main>
  )
}

function InterviewProblem({ loc, position }: { loc: Located; position: number }) {
  return (
    <div className="pane problem-pane">
      <div className="pane-body problem-body">
        <h1>Question {position}</h1>
        <p className="interview-difficulty">{difficultyLabel[loc.question.difficulty]}</p>
        <div className="statement" dangerouslySetInnerHTML={{ __html: markdown(interviewStatement(loc.question.statement)) }} />
        <ChallengeExamples loc={loc} explain={false} />
      </div>
    </div>
  )
}

export default function InterviewPractice({ theme }: { theme: Theme }) {
  const narrow = useMedia('(max-width: 900px)')
  const [round, setRound] = useState(loadInterview)
  const [busy, setBusy] = useState(false)
  const [ending, setEnding] = useState(false)
  const activeRound = useRef(round)
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    document.title = 'Interview practice · PyLadder'
    return () => { mounted.current = false }
  }, [])

  function commit(next: InterviewRound) {
    if (!mounted.current) return
    activeRound.current = next
    saveInterview(next)
    setRound(next)
  }

  if (!round) {
    return (
      <main className="study-page">
        <header>
          <h1>Interview practice</h1>
          <p>Solve three DSA questions from different topics. Choose the approach yourself, then compare your work with the feedback.</p>
        </header>
        <section className="study-card">
          <h2>Mixed DSA round</h2>
          <p>Work at your own pace and move between questions. Topics, hints, and solutions are revealed when you finish. Your interview drafts are saved in this tab separately from your course drafts.</p>
          <button className="btn btn-primary" onClick={() => commit(startInterview())}>
            <Play size={14} /> Start practice
          </button>
        </section>
      </main>
    )
  }

  if (round.finished) return <Feedback round={round} onNewRound={() => {
    setEnding(false)
    commit(startInterview(round.ids))
  }} />

  const id = round.ids[round.index]
  const loc = locate(id)
  if (!loc) return null
  const position = round.index + 1
  const total = round.ids.length

  function goTo(index: number) {
    if (!round || busy) return
    setEnding(false)
    commit({ ...round, index })
  }

  function finish() {
    if (busy || !round) return
    if (!ending && round.ids.some((id) => !round.results[id])) {
      setEnding(true)
      return
    }
    commit({ ...round, finished: true })
  }

  const editor = (
    <EditorArea
      key={id}
      loc={loc}
      theme={theme}
      narrow={narrow}
      interview={{
        draft: round.drafts[id],
        onDraft(value) {
          const current = activeRound.current
          if (current && !current.finished) commit({ ...current, drafts: { ...current.drafts, [id]: value } })
        },
        onSubmit(report) {
          const current = activeRound.current
          if (!current || current.finished) return
          const attempts = (current.results[id]?.attempts ?? 0) + 1
          const result = interviewResult(report, loc.question.tests.length, attempts)
          commit({ ...current, results: { ...current.results, [id]: result } })
        },
        onActivity: setBusy,
      }}
    />
  )

  return (
    <main className="interview-round">
      <header className="interview-bar">
        <span><strong>Interview practice</strong> <span className="muted">Question {position} of {total} · {Object.keys(round.results).length} submitted</span></span>
        <div className="interview-actions">
          <button className="btn btn-ghost" disabled={busy || position === 1} onClick={() => goTo(round.index - 1)}>
            <ChevronLeft size={14} /> Previous
          </button>
          <button className="btn btn-ghost" disabled={busy || position === total} onClick={() => goTo(round.index + 1)}>
            Next <ChevronRight size={14} />
          </button>
          <button className="btn btn-primary" disabled={busy} onClick={finish}>
            {ending ? 'Finish and see feedback' : 'Finish round'}
          </button>
        </div>
        {ending && <p role="status">Some questions have no submission. Finish now to see feedback, or keep working.</p>}
      </header>
      <WorkspaceLayout
        key={id}
        problem={<InterviewProblem loc={loc} position={position} />}
        editor={editor}
        narrow={narrow}
        panelId="pyladder-interview"
      />
    </main>
  )
}
