import { useCallback, useEffect, useState } from 'react'
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels'
import { frontier, isUnlocked, missingRequirements } from '../lib/curriculum'
import { go, useMedia, type Theme } from '../lib/hooks'
import { progress as store, type Progress } from '../lib/progress'
import type { Located } from '../types'
import EditorArea from './EditorArea'
import { Lock, Play } from './Icons'
import ProblemPanel from './ProblemPanel'
import Sidebar from './Sidebar'

export default function Workspace({ loc, progress, theme }: { loc: Located; progress: Progress; theme: Theme }) {
  const [drawer, setDrawer] = useState(false)
  const narrow = useMedia('(max-width: 900px)')
  const unlocked = isUnlocked(loc, progress)
  const closeDrawer = useCallback(() => setDrawer(false), [])

  useEffect(() => {
    if (unlocked) store.setLast(loc.question.id)
  }, [loc.question.id, unlocked])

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

  return (
    <div className="workspace">
      <Sidebar loc={loc} progress={progress} open={drawer} onClose={closeDrawer} />
      <PanelGroup
        key={narrow ? 'v' : 'h'}
        direction={narrow ? 'vertical' : 'horizontal'}
        autoSaveId={narrow ? undefined : 'pyladder-main'}
        className="split"
      >
        <Panel defaultSize={narrow ? 45 : 42} minSize={20}>
          <ProblemPanel key={loc.question.id} loc={loc} progress={progress} onOpenCurriculum={() => setDrawer(true)} />
        </Panel>
        <PanelResizeHandle className={`resize-handle ${narrow ? 'horizontal' : 'vertical'}`} />
        <Panel minSize={30}>
          <EditorArea key={loc.question.id} loc={loc} theme={theme} narrow={narrow} />
        </Panel>
      </PanelGroup>
    </div>
  )
}
