import { useEffect, useMemo, useRef, useState } from 'react'
import { curriculum, frontier, isUnlocked, locate, missingRequirements, moduleSolved, trackQuestions, trackSolvedCount } from '../lib/curriculum'
import { markdown } from '../lib/format'
import { go } from '../lib/hooks'
import type { Progress } from '../lib/progress'
import type { Track } from '../types'
import { Book, Check, ChevronDown, Lock, Map as MapIcon, Play } from './Icons'

export default function Roadmap({ track, progress }: { track: Track; progress: Progress }) {
  const total = trackQuestions(track.id).length
  const solved = trackSolvedCount(track, progress)
  const pct = total ? Math.round((solved / total) * 100) : 0
  const here = frontier(track.id, progress)
  const missing = missingRequirements(track, progress)
  const [openLesson, setOpenLesson] = useState<string | null>(null)
  const currentRef = useRef<HTMLButtonElement>(null)
  const lessonCount = useMemo(() => track.modules.reduce((n, m) => n + m.lessons.length, 0), [track])

  useEffect(() => {
    document.title = `${track.title} roadmap · PyLadder`
    const t = window.setTimeout(() => currentRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 250)
    return () => window.clearTimeout(t)
  }, [track])

  return (
    <main className="roadmap" data-track={track.id}>
      <section className="rm-hero">
        <div className="rm-hero-inner">
          <nav className="rm-tracks" aria-label="Tracks">
            {curriculum.tracks.map((t) => (
              <button key={t.id} className={t.id === track.id ? 'active' : ''} onClick={() => go.track(t.id)}>
                {t.title}
              </button>
            ))}
          </nav>
          <div className="rm-head">
            <div>
              <span className="eyebrow"><MapIcon size={12} /> Roadmap</span>
              <h1>{track.title}</h1>
              <p>{track.tagline}</p>
            </div>
            <div className="rm-stats">
              <div><b>{track.modules.length}</b><span>modules</span></div>
              <div><b>{lessonCount}</b><span>topics</span></div>
              <div><b>{total}</b><span>questions</span></div>
              <div><b>{pct}%</b><span>complete</span></div>
            </div>
          </div>
          <div className="rm-progress"><div style={{ width: `${pct}%` }} /></div>
          <div className="rm-cta">
            {missing.length ? (
              <span className="lock-note"><Lock size={13} /> Finish {missing.map((m) => m.title).join(' & ')} to unlock this track.</span>
            ) : here ? (
              <button className="btn btn-primary btn-lg" onClick={() => go.question(here.question.id)}>
                <Play size={13} /> {solved ? 'Continue' : 'Start'}: {here.question.title}
              </button>
            ) : null}
            <span className="muted">{solved} of {total} solved</span>
          </div>
        </div>
      </section>

      <ol className="rm-path">
        {track.modules.map((m, mi) => {
          const mSolved = moduleSolved(m, progress)
          const first = m.questions[0] && locate(m.questions[0].id)
          const mLocked = !first || !isUnlocked(first, progress)
          const done = m.questions.length > 0 && mSolved === m.questions.length
          return (
            <li key={m.id} className={`rm-module${mLocked ? ' locked' : ''}${done ? ' done' : ''}`}>
              <span className="rm-node">{done ? <Check size={16} /> : mLocked ? <Lock size={14} /> : mi + 1}</span>
              <div className="rm-card">
                <header>
                  <div>
                    <span className="rm-kicker">Module {mi + 1}</span>
                    <h2>{m.title}</h2>
                  </div>
                  <span className="rm-count">{mSolved}/{m.questions.length}</span>
                </header>
                {m.summary && <p className="rm-summary">{m.summary}</p>}
                <div className="rm-bar"><div style={{ width: `${m.questions.length ? (mSolved / m.questions.length) * 100 : 0}%` }} /></div>
                <ul className="rm-lessons">
                  {m.lessons.map((l, li) => {
                    const qs = m.questions.filter((q) => q.topic === l.id || (!q.topic && li === 0))
                    const key = `${m.id}/${l.id}`
                    const open = openLesson === key
                    const chips = [...(l.topics.syntax ?? []), ...(l.topics.math ?? [])].slice(0, 4)
                    return (
                      <li key={l.id} className="rm-lesson">
                        <div className="rm-lesson-row">
                          <button className="rm-lesson-title" onClick={() => setOpenLesson(open ? null : key)} aria-expanded={open}>
                            <span className="rm-topic-n">{li + 1}</span>
                            <span>{l.title}</span>
                            <ChevronDown size={14} className={`chev${open ? ' up' : ''}`} />
                          </button>
                          <div className="rm-qs">
                            {qs.map((q, qi) => {
                              const loc = locate(q.id)!
                              const ok = !!progress.solved[q.id]
                              const unlocked = isUnlocked(loc, progress)
                              const cur = here?.question.id === q.id && !ok
                              return (
                                <button
                                  key={q.id}
                                  ref={cur ? currentRef : undefined}
                                  className={`rm-q d-${q.difficulty}${ok ? ' solved' : ''}${cur ? ' current' : ''}`}
                                  disabled={!unlocked}
                                  onClick={() => go.question(q.id)}
                                  title={`${q.title} · ${q.difficulty}${unlocked ? '' : ' · locked'}`}
                                  aria-label={`${q.title}${ok ? ', solved' : unlocked ? '' : ', locked'}`}
                                >
                                  {ok ? <Check size={13} /> : unlocked ? qi + 1 : <Lock size={11} />}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                        {chips.length > 0 && !open && (
                          <ul className="rm-chips">
                            {chips.map((c) => <li key={c}>{c}</li>)}
                          </ul>
                        )}
                        {open && (
                          <div className="rm-learn">
                            <span className="rm-learn-label"><Book size={13} /> What you'll learn</span>
                            <div className="statement" dangerouslySetInnerHTML={{ __html: markdown(l.learn) }} />
                            {l.example && <pre className="code-block">{l.example}</pre>}
                            <ul className="rm-qlist">
                              {qs.map((q) => (
                                <li key={q.id}>
                                  <span className={`diff-dot d-${q.difficulty}`} /> {q.title}
                                  {progress.solved[q.id] && <Check size={12} />}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            </li>
          )
        })}
      </ol>
    </main>
  )
}
