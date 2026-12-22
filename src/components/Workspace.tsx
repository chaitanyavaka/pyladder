import { useCallback, useEffect, useState } from 'react'
import { frontier, isUnlocked, missingRequirements } from '../lib/curriculum'
import { go, useMedia, type Theme } from '../lib/hooks'
import { progress as store, type Progress } from '../lib/progress'
import type { Located } from '../types'
import EditorArea from './EditorArea'
import { Lock, Play } from './Icons'
import ProblemPanel from './ProblemPanel'
import Sidebar from './Sidebar'
import WorkspaceLayout from './WorkspaceLayout'

interface WorkspaceProps {
  loc: Located
  progress: Progress
  theme: Theme
  review: boolean
  showCode: boolean
}

export default function Workspace({ loc, progress, theme, review, showCode }: WorkspaceProps) {
  const [drawer, setDrawer] = useState(false)
  const narrow = useMedia('(max-width: 900px)')
  const unlocked = isUnlocked(loc, progress)
  const reviewing = review && Boolean(progress.solved[loc.question.id])
  const closeDrawer = useCallback(() => setDrawer(false), [])

  useEffect(() => {
    if (unlocked && !reviewing) store.setLast(loc.question.id)
  }, [loc.question.id, reviewing, unlocked])

  useEffect(() => {
    document.title = `${loc.question.title} · PyLadder`
    return () => {
      document.title = 'PyLadder · Learn Python step by step'
    }
  }, [loc.question.title])

  if (!unlocked) {
    const missing = missingRequirements(loc.track, progress)
    const target = missing.length ? frontier(missing[0].id, progress) : frontier(loc.track.id, progress)
    return (
      <div className="workspace">
        <Sidebar loc={loc} progress={progress} open={drawer} onClose={closeDrawer} />
        <div className="locked-screen">
          <span className="locked-icon"><Lock size={26} /></span>
          <h2>“{loc.question.title}” is locked</h2>
          <p>
            {missing.length
              ? `Finish ${missing.map((m) => m.title).join(' & ')} first. Every rung builds on the one below it.`
              : 'Pass every test of the questions before this one to unlock it.'}
          </p>
          <div className="locked-actions">
            {target && (
              <button className="btn btn-primary" onClick={() => go.question(target.question.id)}>
                <Play size={12} /> Go to “{target.question.title}”
              </button>
            )}
            <button className="btn btn-ghost" onClick={() => setDrawer(true)}>Open curriculum</button>
          </div>
        </div>
      </div>
    )
  }

  const problem = <ProblemPanel key={loc.question.id} loc={loc} progress={progress} review={reviewing} onOpenCurriculum={() => setDrawer(true)} />
  const editor = <EditorArea key={loc.question.id} loc={loc} theme={theme} narrow={narrow} review={reviewing} />

  return (
    <>
      <Sidebar loc={loc} progress={progress} open={drawer} onClose={closeDrawer} />
      <WorkspaceLayout problem={problem} editor={editor} narrow={narrow} showCode={showCode} panelId="pyladder-main" />
    </>
  )
}
