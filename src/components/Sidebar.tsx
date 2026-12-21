import { useEffect, useRef, useState } from 'react'
import { curriculum, isUnlocked, locate, missingRequirements } from '../lib/curriculum'
import { go } from '../lib/hooks'
import type { Progress } from '../lib/progress'
import type { Located, Question } from '../types'
import { Check, ChevronDown, Lock, Map as MapIcon, Search, X } from './Icons'

export default function Sidebar({ loc, progress, open, onClose }: { loc: Located; progress: Progress; open: boolean; onClose: () => void }) {
  const [trackId, setTrackId] = useState(loc.track.id)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ [loc.module.id]: true })
  const currentRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    setTrackId(loc.track.id)
    setExpanded((e) => ({ ...e, [loc.module.id]: true }))
  }, [loc.track.id, loc.module.id])

  useEffect(() => {
    if (open) currentRef.current?.scrollIntoView({ block: 'center' })
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    if (open) window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const track = curriculum.tracks.find((t) => t.id === trackId)!
  const trackLocked = missingRequirements(track, progress)
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()
  const matches = needle
    ? track.modules.flatMap((m) =>
        m.questions.filter((q) => {
          const les = m.lessons.find((l) => l.id === q.topic)
          return [q.title, m.title, les?.title ?? ''].some((t) => t.toLowerCase().includes(needle))
        }),
      )
    : []

  const renderQ = (q: Question) => {
    const l = locate(q.id)!
    const unlocked = isUnlocked(l, progress)
    const solvedQ = !!progress.solved[q.id]
    const current = q.id === loc.question.id
    return (
      <li key={q.id}>
        <button
          ref={current ? currentRef : undefined}
          className={`q-row${current ? ' current' : ''}${solvedQ ? ' solved' : ''}`}
          disabled={!unlocked}
          onClick={() => {
            go.question(q.id)
            onClose()
          }}
          title={unlocked ? q.title : 'Solve the questions before this one to unlock it'}
        >
          <span className="q-state">{solvedQ ? <Check size={12} /> : unlocked ? <span className="open-dot" /> : <Lock size={11} />}</span>
          <span className="q-title">{q.title}</span>
          <span className={`diff-dot d-${q.difficulty}`} title={q.difficulty} />
        </button>
      </li>
    )
  }

  return (
    <>
      <div className={`scrim${open ? ' show' : ''}`} onClick={onClose} />
      <aside className={`sidebar${open ? ' open' : ''}`} aria-label="Curriculum" aria-hidden={!open}>
        <div className="sidebar-head">
          <h2>Curriculum</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close curriculum"><X /></button>
        </div>
        <div className="track-tabs" role="tablist">
          {curriculum.tracks.map((t) => (
            <button key={t.id} role="tab" aria-selected={t.id === trackId} className={t.id === trackId ? 'active' : ''} onClick={() => setTrackId(t.id)}>
              {t.id === 'foundations' ? 'Foundations' : t.id === 'dsa' ? 'DSA' : t.id === 'ai' ? 'AI' : t.title}
            </button>
          ))}
        </div>
        {trackLocked.length > 0 && (
          <p className="sidebar-lock"><Lock size={13} /> Finish {trackLocked.map((t) => t.title).join(' & ')} to unlock this track.</p>
        )}
        <label className="side-search">
          <Search size={14} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search questions or topics" aria-label="Search questions or topics" />
        </label>
        <button className="side-roadmap" onClick={() => { go.track(trackId); onClose() }}>
          <MapIcon size={14} /> Open the {track.title} roadmap
        </button>
        {needle ? (
          <div className="module-list">
            <p className="muted small search-count">{matches.length} match{matches.length === 1 ? '' : 'es'}</p>
            <ul className="q-list flat">{matches.map(renderQ)}</ul>
          </div>
        ) : (
        <div className="module-list">
          {track.modules.map((m, mi) => {
            const solved = m.questions.filter((q) => progress.solved[q.id]).length
            const isOpen = expanded[m.id]
            return (
              <section key={m.id} className="module">
                <button className="module-row" onClick={() => setExpanded((e) => ({ ...e, [m.id]: !e[m.id] }))} aria-expanded={!!isOpen}>
                  <span className={`module-num${solved === m.questions.length && solved > 0 ? ' done' : ''}`}>
                    {solved === m.questions.length && solved > 0 ? <Check size={12} /> : mi + 1}
                  </span>
                  <span className="module-title">{m.title}</span>
                  <span className="module-count">{solved}/{m.questions.length}</span>
                  <ChevronDown size={14} className={`chev${isOpen ? ' up' : ''}`} />
                </button>
                <div className="module-bar"><div style={{ width: `${m.questions.length ? (solved / m.questions.length) * 100 : 0}%` }} /></div>
                {isOpen && (
                  <div className="q-groups">
                    {m.lessons.map((les, li) => {
                      const qs = m.questions.filter((q) => (q.topic ?? m.lessons[0].id) === les.id)
                      const lDone = qs.length > 0 && qs.every((q) => progress.solved[q.id])
                      return (
                        <div className="q-group" key={les.id}>
                          <div className={`q-group-title${lDone ? ' done' : ''}`}>
                            <span>{li + 1}. {les.title}</span>
                            {lDone && <Check size={11} />}
                          </div>
                          <ul className="q-list">{qs.map(renderQ)}</ul>
                        </div>
                      )
                    })}
                  </div>
                )}
              </section>
            )
          })}
        </div>
        )}
      </aside>
    </>
  )
}
