import { useEffect, useState } from 'react'
import { lessonHref, type ChallengeLink } from '../lib/hooks'
import { runner, type RunnerState } from '../lib/runner'
import { skillDocumentation } from '../lib/skillDocumentation'
import { studyGuide } from '../lib/studyGuide'
import { studyReference } from '../lib/studyReference'
import { skillKey, type StudyLesson } from '../lib/studySkills'
import type { Topics } from '../types'
import { Brain, Code, Play, Reset, Sigma, Sparkle, Spinner } from './Icons'

const skillGroups: { key: keyof Topics; label: string; icon: JSX.Element }[] = [
  { key: 'concepts', label: 'Core ideas', icon: <Brain size={14} /> },
  { key: 'syntax', label: 'Python syntax and tools', icon: <Code size={14} /> },
  { key: 'math', label: 'Math and formulas', icon: <Sigma size={14} /> },
]

interface LearningTopicsProps {
  topics: Topics
  title?: string
  linkSkill?: (skill: string) => StudyLesson
  from?: ChallengeLink
  moduleId?: string
  lessonId: string
}

export function LearningTopics({ topics, title = 'What to learn', linkSkill, from, moduleId, lessonId }: LearningTopicsProps) {
  const syntax = (topics.syntax ?? []).map((name) => ({
    name,
    documentation: skillDocumentation(name, moduleId),
  }))
  const documented = syntax.filter((item) => item.documentation)
  const ideas = [...(topics.concepts ?? []), ...syntax.filter((item) => !item.documentation).map((item) => item.name)]
  const listed = new Set<string>()
  const groups = skillGroups.flatMap((group) => {
    const start = listed.size + 1
    const candidates = group.key === 'syntax' ? documented : (group.key === 'concepts' ? ideas : topics.math ?? [])
      .map((name) => ({ name, documentation: studyReference(name, group.key === 'math' ? 'math' : 'concepts', moduleId, lessonId) }))
    const items = candidates.filter((item) => {
      const key = skillKey(item.name)
      if (listed.has(key)) return false
      listed.add(key)
      return true
    })
    return items.length ? [{ ...group, start, items }] : []
  })

  if (!groups.length) return null

  return (
    <section className="learning-topics" aria-label={title}>
      <h4>{title}</h4>
      {groups.some(({ key }) => key !== 'syntax') && (
        <p className="learning-help">Tap or click a Core idea or Math skill for a short explanation and example.</p>
      )}
      {groups.map(({ key, label, icon, start, items }) => (
        <div className="learning-group" key={key}>
          <h5>{icon} {label}</h5>
          <ol start={start}>
            {items.map(({ name: item, documentation }) => {
              const guide = key === 'syntax' ? undefined : studyGuide(item, lessonId)
              const lesson = documentation ? undefined : linkSkill?.(item)
              return (
                <li key={item}>
                  {guide ? (
                    <details className="skill-guide">
                      <summary>{item}</summary>
                      <div className="skill-guide-content">
                        {guide.title && <strong>{guide.title}</strong>}
                        <p>{guide.explanation}</p>
                        <p><strong>Example.</strong> {guide.example}</p>
                        {documentation ? (
                          <a className="skill-guide-reference" href={documentation} target="_blank" rel="noopener noreferrer"
                            aria-label={'Read more about ' + item + ' (opens in a new tab)'}>
                            Read more
                          </a>
                        ) : lesson && (
                          <a className="skill-guide-reference" href={lessonHref(lesson, from)}>
                            Open lesson
                          </a>
                        )}
                      </div>
                    </details>
                  ) : documentation ? (
                    <a href={documentation} target="_blank" rel="noopener noreferrer" aria-label={item + ' documentation'}>
                      {item}
                    </a>
                  ) : lesson ? (
                    <a
                      href={lessonHref(lesson, from)}
                      aria-label={item + ', lesson: ' + lesson.title}
                      title={lesson.trackTitle + ' · ' + lesson.title}
                    >
                      {item}
                    </a>
                  ) : item}
                </li>
              )
            })}
          </ol>
        </div>
      ))}
    </section>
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
