import { useState, type ReactNode } from 'react'
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels'
import { Book, Code } from './Icons'

interface WorkspaceLayoutProps {
  problem: ReactNode
  editor: ReactNode
  narrow: boolean
  showCode?: boolean
  panelId: string
}

export default function WorkspaceLayout({ problem, editor, narrow, showCode, panelId }: WorkspaceLayoutProps) {
  const [mobileView, setMobileView] = useState<'problem' | 'code'>(showCode ? 'code' : 'problem')

  return (
    <div className={`workspace${narrow ? ' workspace-mobile' : ''}`}>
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
        <PanelGroup direction="horizontal" autoSaveId={panelId} className="split">
          <Panel defaultSize={42} minSize={20}>{problem}</Panel>
          <PanelResizeHandle className="resize-handle vertical" />
          <Panel minSize={30}>{editor}</Panel>
        </PanelGroup>
      )}
    </div>
  )
}
