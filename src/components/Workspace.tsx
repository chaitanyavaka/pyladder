import { useCallback, useEffect, useState } from 'react'
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels'
import { frontier, isUnlocked, missingRequirements } from '../lib/curriculum'
import { go, useMedia, type Theme } from '../lib/hooks'
import { progress as store, type Progress } from '../lib/progress'
import type { Located } from '../types'
import EditorArea from './EditorArea'
import { Book, Code, Lock, Play } from './Icons'
import ProblemPanel from './ProblemPanel'
import Sidebar from './Sidebar'

export default function Workspace({ loc, progress, theme }: { loc: Located; progress: Progress; theme: Theme }) {
  const [drawer, setDrawer] = useState(false)
  const [mobileView, setMobileView] = useState<'problem' | 'code'>('problem')
  const narrow = useMedia('(max-width: 900px)')
  const unlocked = isUnlocked(loc, progress)
  const closeDrawer = useCallback(() => setDrawer(false), [])

  useEffect(() => {
    setMobileView('problem')
  }, [loc.question.id])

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

  const problem = <ProblemPanel key={loc.question.id} loc={loc} progress={progress} onOpenCurriculum={() => setDrawer(true)} />
  const editor = <EditorArea key={loc.question.id} loc={loc} theme={theme} narrow={narrow} />

  return (
    <div className={`workspace${narrow ? ' workspace-mobile' : ''}`}>
      <Sidebar loc={loc} progress={progress} open={drawer} onClose={closeDrawer} />
      {narrow ? (
        <>
          <div className="mobile-workspace-switch" role="group" aria-label="Workspace view">
            <button aria-pressed={mobileView === 'problem'} onClick={() => setMobileView('problem')}>
              <Book size={15} /> Problem
            </button>
            <button aria-pressed={mobileView === 'code'} onClick={() => setMobileView('code')}>
              <Code size={15} /> Code
            </button>
          </div>
          <section className="mobile-workspace-pane" aria-label="Problem" hidden={mobileView !== 'problem'}>{problem}</section>
          <section className="mobile-workspace-pane" aria-label="Code workspace" hidden={mobileView !== 'code'}>{editor}</section>
        </>
      ) : (
        <PanelGroup direction="horizontal" autoSaveId="pyladder-main" className="split">
          <Panel defaultSize={42} minSize={20}>{problem}</Panel>
          <PanelResizeHandle className="resize-handle vertical" />
          <Panel minSize={30}>{editor}</Panel>
        </PanelGroup>
      )}
    </div>
  )
}
