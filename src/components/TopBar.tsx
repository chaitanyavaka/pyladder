import { useEffect, useRef, useState } from 'react'
import { levelOf, streakOf, xpOf } from '../lib/curriculum'
import { go, type Theme } from '../lib/hooks'
import { progress, useProgress } from '../lib/progress'
import { runner, type RunnerState } from '../lib/runner'
import type { Located } from '../types'
import { Bolt, Flame, Logo, Map as MapIcon, Moon, Reset, Spinner, Sun } from './Icons'

function useRunnerState() {
  const [s, setS] = useState<RunnerState>({ status: 'loading', text: 'Starting Python…' })
  useEffect(() => runner.subscribe(setS), [])
  return s
}

export default function TopBar({ theme, onTheme, loc, roadmapTrack }: { theme: Theme; onTheme: (t: Theme) => void; loc?: Located; roadmapTrack?: string }) {
  const p = useProgress()
  const xp = xpOf(p)
  const lv = levelOf(xp)
  const streak = streakOf(p)
  const rs = useRunnerState()
  const [menu, setMenu] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menu) return
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenu(false)
    }
    window.addEventListener('mousedown', close)
    return () => window.removeEventListener('mousedown', close)
  }, [menu])

  return (
    <header className="topbar">
      <button className="brand" onClick={go.home} aria-label="PyLadder home">
        <Logo />
        <span className="brand-name">Py<span>Ladder</span></span>
      </button>

      {loc && (
        <nav className="crumbs" aria-label="Where you are">
          <button onClick={() => go.track(loc.track.id)}>{loc.track.title}</button>
          <span className="sep">/</span>
          <span className="crumb-module">{loc.module.title}</span>
        </nav>
      )}

      <div className="topbar-right">
        <div className="py-status" role="status" data-status={rs.status} title={rs.status === 'error' ? rs.text : undefined}>
          {rs.status === 'loading' || rs.status === 'busy' ? <Spinner size={12} /> : <span className="dot" />}
          <span className="py-status-label">
            {rs.status === 'ready' && `Python ${rs.python}`}
            {rs.status === 'loading' && rs.text}
            {rs.status === 'busy' && rs.text}
            {rs.status === 'error' && 'Python offline'}
          </span>
        </div>

        <a className="btn btn-ghost btn-sm roadmap-link" href={`#/track/${roadmapTrack ?? loc?.track.id ?? 'foundations'}`} aria-label="Roadmap">
          <MapIcon size={16} /> <span>Roadmap</span>
        </a>

        <div className={`streak${streak.today ? ' lit' : ''}`} title={streak.today ? `${streak.days}-day streak. Solved today!` : streak.days ? `${streak.days}-day streak. Solve one today to keep it.` : 'Solve a question to start a streak'}>
          <Flame size={15} /> <b>{streak.days}</b>
        </div>

        <div className="xp" title={`Level ${lv.level} · ${xp} XP · ${lv.span - lv.into} XP to level ${lv.level + 1}`}>
          <span className="xp-level"><Bolt size={12} /> Lv {lv.level}</span>
          <div className="xp-bar"><div style={{ width: `${(lv.into / lv.span) * 100}%` }} /></div>
          <span className="xp-num">{xp} XP</span>
        </div>

        <button
          className="icon-btn"
          onClick={() => onTheme(theme === 'dark' ? 'light' : 'dark')}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
        >
          {theme === 'dark' ? <Sun /> : <Moon />}
        </button>

        <div className="menu-wrap" ref={menuRef}>
          <button className="icon-btn" onClick={() => setMenu((m) => !m)} aria-label="More" aria-expanded={menu}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>
          </button>
          {menu && (
            <div className="menu" role="menu">
              <a className="menu-item" role="menuitem" href="#/interview" onClick={() => setMenu(false)}>Interview practice</a>
              <a className="menu-item" role="menuitem" href="#/review" onClick={() => setMenu(false)}>Review queue</a>
              <a className="menu-item" role="menuitem" href="#/progress" onClick={() => setMenu(false)}>Progress transfer</a>
              <button
                role="menuitem"
                className="menu-item danger"
                onClick={() => {
                  setMenu(false)
                  if (window.confirm('Reset all progress and saved code? This cannot be undone.')) {
                    progress.reset()
                    go.home()
                  }
                }}
              >
                <Reset /> Reset all progress
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
