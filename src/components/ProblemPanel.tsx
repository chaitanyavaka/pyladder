import { useMemo, useState } from 'react'
import { nextInTrack, prevInTrack } from '../lib/curriculum'
import { difficultyLabel, markdown, pyRepr } from '../lib/format'
import { go } from '../lib/hooks'
import { progress as store, type Progress } from '../lib/progress'
import type { Located, Topics } from '../types'
import { Book, Bulb, Check, ChevronDown, ChevronLeft, ChevronRight, External, Lock, Menu } from './Icons'
import { TopicGroups, TryIt } from './LessonTools'

function mergeTopics(a: Topics, b: Topics): Topics {
  const out: Topics = {}
  for (const k of ['syntax', 'math', 'concepts'] as const) {
    const v = [...new Set([...(a[k] ?? []), ...(b[k] ?? [])])]
    if (v.length) out[k] = v
  }
  return out
}

function LessonCard({ loc }: { loc: Located }) {
  const { lesson, module } = loc
  const [open, setOpen] = useState(() => loc.indexInLesson === 0)
  const topics = mergeTopics(lesson.topics ?? {}, loc.question.topics ?? {})
  const hasTopics = Object.keys(topics).length > 0
  return (
    <section className="lesson-card" aria-label="Topic lesson">
      <header className="lesson-head">
        <div>
          <span className="lesson-kicker">
            Topic {loc.lessonIndex + 1} of {module.lessons.length} · {module.title}
          </span>
          <h3>{lesson.title}</h3>
        </div>
        <span className="lesson-position">Practice {loc.indexInLesson + 1} of {loc.lessonSize}</span>
      </header>

      {hasTopics && (
        <div className="master">
          <span className="master-label"><Book size={14} /> What to learn</span>
          <TopicGroups topics={topics} />
        </div>
      )}

      <button className="lesson-toggle" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <ChevronDown size={14} className={`chev${open ? ' up' : ''}`} /> {open ? 'Hide lesson and example' : 'Open lesson and Try it'}
      </button>
      {open && (
        <div className="lesson-body">
          <div className="statement" dangerouslySetInnerHTML={{ __html: markdown(lesson.learn) }} />
          {lesson.example && <TryIt code={lesson.example} />}
        </div>
      )}
    </section>
  )
}

function Examples({ loc }: { loc: Located }) {
  const q = loc.question
  const visible = q.tests.filter((t) => !t.hidden)
  if (!visible.length) return null
  return (
    <section className="examples" aria-labelledby="sample-tests-title">
      <h2 id="sample-tests-title">Sample tests</h2>
      {visible.map((t, i) => (
        <div className="example" key={i}>
          <h3>Sample {i + 1}{t.label && q.mode !== 'assert' ? ` · ${t.label}` : ''}</h3>
          {q.mode === 'stdout' && (
            <div className="io">
              <div><span className="io-label">Standard input</span><pre>{t.input || '(no input)'}</pre></div>
              <div><span className="io-label">Expected output</span><pre>{t.output || '(no output)'}</pre></div>
            </div>
          )}
          {q.mode === 'function' && (
            <div className="io">
              <div><span className="io-label">Function call</span><pre>{`${q.function}(${(t.args ?? []).map(pyRepr).join(', ')})`}</pre></div>
              <div><span className="io-label">Expected return value</span><pre>{pyRepr(t.expected)}</pre></div>
            </div>
          )}
          {q.mode === 'assert' && (
            <div className="io">
              {t.label && <p className="assert-label">{t.label}</p>}
              <div><span className="io-label">Expected behavior checked by Python</span><pre>{t.code}</pre></div>
            </div>
          )}
          {t.explain && <p className="explain">{t.explain}</p>}
        </div>
      ))}
    </section>
  )
}

function Hints({ loc, progress }: { loc: Located; progress: Progress }) {
  const hints = loc.question.hints ?? []
  const shown = progress.hintsShown[loc.question.id] ?? 0
  if (!hints.length) return null
  return (
    <section className="hints">
      {hints.slice(0, shown).map((h, i) => (
        <div className="hint" key={i}>
          <span className="hint-n"><Bulb size={13} /> Hint {i + 1}</span>
          <div dangerouslySetInnerHTML={{ __html: markdown(h) }} />
        </div>
      ))}
      {shown < hints.length && (
        <button className="btn btn-soft" onClick={() => store.showHint(loc.question.id, shown + 1)}>
          <Bulb size={14} /> {shown === 0 ? 'Stuck? Show a hint' : `Show hint ${shown + 1} of ${hints.length}`}
        </button>
      )}
    </section>
  )
}

export default function ProblemPanel({ loc, progress, onOpenCurriculum }: { loc: Located; progress: Progress; onOpenCurriculum: () => void }) {
  const q = loc.question
  const [tab, setTab] = useState<'problem' | 'solution'>('problem')
  const solved = !!progress.solved[q.id]
  const html = useMemo(() => markdown(q.statement), [q.statement])
  const prev = prevInTrack(loc)
  const next = nextInTrack(loc)
  const hiddenCount = q.tests.filter((t) => t.hidden).length
  const hasInput = q.tests.some((t) => !!t.input)
  const submission = q.mode === 'stdout'
    ? hasInput ? 'Read from standard input and print only the requested output.' : 'No input is provided. Print the requested output.'
    : q.mode === 'function' ? `Keep the name ${q.function} and return the requested value.`
    : 'Implement the names shown in the starter code. The sample checks call your code directly.'

  return (
    <div className="pane problem-pane">
      <div className="pane-head">
        <button className="btn btn-ghost btn-sm" onClick={onOpenCurriculum}>
          <Menu size={15} /> Curriculum
        </button>
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'problem'} className={tab === 'problem' ? 'active' : ''} onClick={() => setTab('problem')}>
            Problem
          </button>
          <button role="tab" aria-selected={tab === 'solution'} className={tab === 'solution' ? 'active' : ''} onClick={() => setTab('solution')}>
            {solved ? null : <Lock size={12} />} Solution
          </button>
        </div>
        <div className="nav-arrows">
          <button className="icon-btn" disabled={!prev} onClick={() => prev && go.question(prev.question.id)} aria-label="Previous question" title="Previous question">
            <ChevronLeft />
          </button>
          <button
            className="icon-btn"
            disabled={!next || !solved}
            onClick={() => next && go.question(next.question.id)}
            aria-label="Next question"
            title={solved ? 'Next question' : 'Pass all tests to unlock the next question'}
          >
            <ChevronRight />
          </button>
        </div>
      </div>

      <div className="pane-body problem-body">
        <div className="q-meta">
          <span className="q-index">
            Module {loc.moduleIndex + 1} · Question {loc.indexInModule + 1} of {loc.module.questions.length}
          </span>
          <h1>{q.title}</h1>
          <div className="q-badges">
            <span className={`badge d-${q.difficulty}`}>{difficultyLabel[q.difficulty]}</span>
            <span className="badge badge-muted">{q.mode === 'stdout' ? 'Read input · print output' : q.mode === 'function' ? `Write ${q.function}()` : 'Pass the checks'}</span>
            {q.packages?.map((p) => <span className="badge badge-muted" key={p}>{p}</span>)}
            {solved && <span className="badge badge-solved"><Check size={12} /> Solved</span>}
          </div>
        </div>

        {tab === 'problem' ? (
          <>
            <LessonCard loc={loc} />
            <section className="challenge" aria-labelledby="challenge-title">
              <h2 id="challenge-title">Your challenge</h2>
              <article className="statement" dangerouslySetInnerHTML={{ __html: html }} />
            </section>
            <aside className="submission-guide" aria-label="What to submit">
              <strong>What to submit</strong>
              <span>{submission}</span>
            </aside>
            <Examples loc={loc} />
            {hiddenCount > 0 && (
              <p className="hidden-note">
                {hiddenCount === 1 ? '+ 1 hidden test also runs when you submit.' : `+ ${hiddenCount} hidden tests check edge cases when you submit.`}
              </p>
            )}
            <Hints loc={loc} progress={progress} />
            {q.practice?.length ? (
              <section className="practice">
                <h4>Practice the same pattern elsewhere</h4>
                {q.practice.map((p) => (
                  <a key={p.url} href={p.url} target="_blank" rel="noreferrer">
                    {p.name} <External size={12} />
                  </a>
                ))}
              </section>
            ) : null}
          </>
        ) : solved ? (
          <section className="solution">
            <p>One clean way to solve it. Yours may be different and still correct.</p>
            <pre className="code-block">{q.solution}</pre>
          </section>
        ) : (
          <section className="solution-locked">
            <Lock size={28} />
            <h3>Solve it to see the solution</h3>
            <p>Pass every test first. If you're stuck, open a hint on the Problem tab.</p>
          </section>
        )}
      </div>
    </div>
  )
}
