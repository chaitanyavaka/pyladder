import { frontier, isTrackComplete, levelOf, locate, missingRequirements, streakOf, totalQuestions, trackQuestions, trackSolvedCount, xpOf } from '../lib/curriculum'
import { go } from '../lib/hooks'
import type { Progress } from '../lib/progress'
import type { Track } from '../types'
import { Book, Brain, Check, Code, Lock, Map as MapIcon, Play, Send, Sigma, Trophy } from './Icons'

const trackIcon: Record<string, JSX.Element> = {
  foundations: <Code size={20} />,
  dsa: <Sigma size={20} />,
  ai: <Brain size={20} />,
}

function Ring({ value, size = 54 }: { value: number; size?: number }) {
  const r = (size - 6) / 2
  const c = 2 * Math.PI * r
  return (
    <svg width={size} height={size} className="ring" aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} className="ring-bg" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        className="ring-fg"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - value)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  )
}

export default function Home({ progress, tracks }: { progress: Progress; tracks: Track[] }) {
  const solvedTotal = Object.keys(progress.solved).length
  const last = progress.last ? locate(progress.last) : undefined
  const resume = last && !progress.solved[last.question.id] ? last : frontier(tracks[0]?.id ?? '', progress)
  const started = solvedTotal > 0

  return (
    <main className="home">
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">Free · runs in your browser · nothing to install</span>
          <h1>
            Climb from <code>print()</code> to <span className="grad">AI engineer</span>.
          </h1>
          <p className="lead">
            {totalQuestions} hand-ordered Python challenges. Each one tells you exactly which syntax and math to master
            first. Pass every test to unlock the next rung.
          </p>
          <div className="hero-cta">
            {resume && (
              <button className="btn btn-primary btn-lg" onClick={() => go.question(resume.question.id)}>
                <Play size={14} /> {started ? 'Continue' : 'Start climbing'}
                <span className="cta-sub">{resume.question.title}</span>
              </button>
            )}
            <a className="btn btn-ghost btn-lg" href="#ladder">See the ladder</a>
            <a className="btn btn-ghost btn-lg" href="#/review">Review queue</a>
            <a className="btn btn-ghost btn-lg" href="#/interview">Interview practice</a>
          </div>
          <ul className="hero-stats">
            <li><b>{totalQuestions}</b> questions</li>
            <li><b>{tracks.reduce((n, t) => n + t.modules.reduce((k, m) => k + (m.lessons?.length ?? 1), 0), 0)}</b> topics</li>
            <li><b>{solvedTotal}</b> solved</li>
            <li><b>Lv {levelOf(xpOf(progress)).level}</b> {xpOf(progress)} XP · {streakOf(progress).days}-day streak</li>
          </ul>
        </div>

        <div className="hero-visual" aria-hidden>
          <div className="mock-card">
            <div className="mock-head"><span /><span /><span /><em>main.py</em></div>
            <pre>
              <span className="tk-k">def</span> <span className="tk-f">two_sum</span>(nums, target):{'\n'}
              {'    '}seen = {'{}'}{'\n'}
              {'    '}<span className="tk-k">for</span> i, n <span className="tk-k">in</span> <span className="tk-b">enumerate</span>(nums):{'\n'}
              {'        '}<span className="tk-k">if</span> target - n <span className="tk-k">in</span> seen:{'\n'}
              {'            '}<span className="tk-k">return</span> [seen[target - n], i]{'\n'}
              {'        '}seen[n] = i
            </pre>
            <div className="mock-tests">
              <span className="pass"><Check size={12} /> Test 1</span>
              <span className="pass"><Check size={12} /> Test 2</span>
              <span className="pass"><Check size={12} /> Hidden 3</span>
              <span className="pass"><Check size={12} /> Hidden 4</span>
            </div>
            <div className="mock-accepted"><Trophy size={14} /> Accepted · next question unlocked</div>
          </div>
        </div>
      </section>

      <section className="how">
        <div className="how-step">
          <span className="how-n"><Book size={18} /></span>
          <h3>Learn the topics first</h3>
          <p>Every question lists the syntax, math and ideas you need, so you always know what to study.</p>
        </div>
        <div className="how-step">
          <span className="how-n"><Code size={18} /></span>
          <h3>Write real Python</h3>
          <p>A VS Code–style editor next to the question, running real Python in your browser.</p>
        </div>
        <div className="how-step">
          <span className="how-n"><Send size={18} /></span>
          <h3>Pass every test to climb</h3>
          <p>Hidden test cases check edge cases. Only a fully correct answer unlocks the next question.</p>
        </div>
      </section>

      <section className="ladder" id="ladder">
        <h2>The ladder</h2>
        <p className="section-sub">Start with Python Foundations. Finishing it unlocks both advanced tracks.</p>
        <div className="track-grid">
          {tracks.map((t, i) => {
            const total = trackQuestions(t.id).length
            const solved = trackSolvedCount(t, progress)
            const missing = missingRequirements(t, progress)
            const locked = missing.length > 0
            const done = isTrackComplete(t.id, progress)
            const where = frontier(t.id, progress)
            return (
              <article key={t.id} className={`track-card${locked ? ' locked' : ''}`} data-track={t.id}>
                <header>
                  <span className="track-icon">{trackIcon[t.id] ?? <Code size={20} />}</span>
                  <div>
                    <span className="track-step">Track {i + 1}</span>
                    <h3>{t.title}</h3>
                  </div>
                  <div className="ring-wrap">
                    <Ring value={total ? solved / total : 0} />
                    <span>{total ? Math.round((solved / total) * 100) : 0}%</span>
                  </div>
                </header>
                <p>{t.tagline}</p>
                <ol className="module-chips">
                  {t.modules.map((m) => {
                    const mDone = m.questions.length > 0 && m.questions.every((q) => progress.solved[q.id])
                    return (
                      <li key={m.id} className={mDone ? 'done' : ''}>
                        {mDone && <Check size={11} />} {m.title}
                      </li>
                    )
                  })}
                </ol>
                <footer>
                  <span className="track-count">{solved} / {total} solved</span>
                    <div className="track-actions">
                      <a className="btn btn-ghost" href={`#/track/${t.id}`} aria-label={`${t.title} roadmap`}>
                        <MapIcon size={13} /> {locked ? 'Preview roadmap' : 'Roadmap'}
                      </a>
                      {locked ? (
                        <span className="lock-note"><Lock size={13} /> Finish {missing.map((track) => track.title).join(' & ')} to unlock practice</span>
                      ) : where && (
                        <button className="btn btn-primary" onClick={() => go.question(where.question.id)}>
                          {done ? 'Review' : solved ? 'Continue' : 'Start'} <Play size={12} />
                        </button>
                      )}
                    </div>
                </footer>
              </article>
            )
          })}
        </div>
      </section>

      <footer className="site-footer">
        <span>PyLadder · progress is saved in this browser only.</span>
        <span>Python runs in your browser with Pyodide.</span>
      </footer>
    </main>
  )
}
