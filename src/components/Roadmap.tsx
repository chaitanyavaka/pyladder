import { useEffect, useRef, useState } from 'react'
import { curriculum, frontier, isUnlocked, locate, missingRequirements, moduleSolved, trackQuestions, trackSolvedCount } from '../lib/curriculum'
import { markdown } from '../lib/format'
import { go } from '../lib/hooks'
import type { Progress } from '../lib/progress'
import type { LessonAddress, Track } from '../types'
import { Check, ChevronDown, ChevronLeft, ChevronRight, Lock, Map as MapIcon, Play } from './Icons'
import { LearningTopics, TryIt } from './LessonTools'

interface RoadmapProps {
  track: Track
  progress: Progress
  lesson?: LessonAddress
  backHref?: string
}

export default function Roadmap({ track, progress, lesson, backHref }: RoadmapProps) {
  const total = trackQuestions(track.id).length
  const solved = trackSolvedCount(track, progress)
  const pct = total ? Math.round((solved / total) * 100) : 0
  const here = frontier(track.id, progress)
  const missing = missingRequirements(track, progress)
  const linkedLesson = lesson ? lesson.moduleId + '/' + lesson.lessonId : null
  const [openLesson, setOpenLesson] = useState(linkedLesson)
  const linkedTitle = useRef<HTMLButtonElement>(null)
  const lessonCount = track.modules.reduce((count, module) => count + module.lessons.length, 0)

  useEffect(() => {
    document.title = `${track.title} roadmap · PyLadder`
  }, [track.title])

  useEffect(() => {
    const title = linkedTitle.current
    if (!title) return
    const frame = requestAnimationFrame(() => {
      title.focus({ preventScroll: true })
      title.scrollIntoView({ block: 'start' })
    })
    return () => cancelAnimationFrame(frame)
  }, [linkedLesson])

  return (
    <main className="roadmap" data-track={track.id}>
      <nav className="rm-tracks" aria-label="Roadmap tracks">
        <div className="rm-tracks-inner">
          {curriculum.tracks.map((item) => {
            const locked = missingRequirements(item, progress).length > 0
            const label = item.id === 'foundations' ? 'Foundations' : item.id === 'dsa' ? 'DSA' : item.title
            return (
              <a
                key={item.id}
                href={`#/track/${item.id}`}
                aria-current={item.id === track.id ? 'page' : undefined}
                aria-label={`${item.title}${locked ? ', preview' : ''}`}
              >
                {locked && <Lock size={12} />}
                {label}
              </a>
            )
          })}
        </div>
      </nav>
      <section className="rm-hero">
        <div className="rm-hero-inner">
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
              <p className="rm-preview-note">
                <Lock size={14} />
                <span><strong>You can browse these lessons now.</strong> Finish <a href={`#/track/${missing[0].id}`}>{missing[0].title}</a> to unlock the exercises.</span>
              </p>
            ) : here ? (
              <button className="btn btn-primary btn-lg" onClick={() => go.question(here.question.id)}>
                <Play size={13} /> {solved ? 'Continue' : 'Start'}: {here.question.title}
              </button>
            ) : null}
            <span className="muted">{solved} of {total} solved</span>
          </div>
        </div>
      </section>

      <div className="rm-module-jump">
        <label htmlFor="roadmap-module">Jump to a module</label>
        <select
          id="roadmap-module"
          value=""
          onChange={(event) => {
            document.getElementById('roadmap-module-' + event.target.value)?.scrollIntoView({ block: 'start' })
          }}
        >
          <option value="" disabled>Choose a module</option>
          {track.modules.map((module) => <option key={module.id} value={module.id}>{module.title}</option>)}
        </select>
      </div>

      <ol className="rm-path">
        {track.modules.map((m, mi) => {
          const mSolved = moduleSolved(m, progress)
          const first = m.questions[0] && locate(m.questions[0].id)
          const mLocked = !first || !isUnlocked(first, progress)
          const done = m.questions.length > 0 && mSolved === m.questions.length
          return (
            <li key={m.id} id={'roadmap-module-' + m.id} className={`rm-module${mLocked ? ' locked' : ''}${done ? ' done' : ''}`}>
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
                    const focus = [...(l.topics.concepts ?? []), ...(l.topics.syntax ?? []), ...(l.topics.math ?? [])].slice(0, 2)
                    return (
                      <li key={l.id} className="rm-lesson">
                        <div className="rm-lesson-row">
                          <button
                            className="rm-lesson-title"
                            ref={key === linkedLesson ? linkedTitle : undefined}
                            onClick={() => setOpenLesson(open ? null : key)}
                            aria-expanded={open}
                          >
                            <span className="rm-topic-n">{li + 1}</span>
                            <span>{l.title}<small>{qs.length} practice questions</small></span>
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
                        {focus.length > 0 && !open && (
                          <p className="rm-focus"><strong>Focus</strong> {focus.join(' · ')}</p>
                        )}
                        {open && (
                          <div className="rm-learn">
                            {backHref && key === linkedLesson && (
                              <a className="btn btn-secondary lesson-return" href={backHref}>
                                <ChevronLeft size={16} /> Back to challenge
                              </a>
                            )}
                            <LearningTopics topics={l.topics} moduleId={m.id} lessonId={l.id} />
                            <div className="statement" dangerouslySetInnerHTML={{ __html: markdown(l.learn) }} />
                            {l.example && <TryIt code={l.example} />}
                            <h3 className="rm-practice-heading">Practice this topic</h3>
                            <ul className="rm-qlist">
                              {qs.map((q) => {
                                const unlocked = isUnlocked(locate(q.id)!, progress)
                                const solvedQuestion = !!progress.solved[q.id]
                                return (
                                  <li key={q.id}>
                                    <button type="button" className="rm-practice-link" disabled={!unlocked} onClick={() => go.question(q.id)}>
                                      <span>{q.title}</span>
                                      <small>{solvedQuestion ? 'Solved' : unlocked ? 'Open question' : 'Locked'}</small>
                                      {solvedQuestion ? <Check size={14} /> : unlocked ? <ChevronRight size={14} /> : <Lock size={13} />}
                                    </button>
                                  </li>
                                )
                              })}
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
