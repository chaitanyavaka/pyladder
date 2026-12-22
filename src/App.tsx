import { useEffect } from 'react'
import Home from './components/Home'
import InterviewPractice from './components/InterviewPractice'
import ProgressTransfer from './components/ProgressTransfer'
import ReviewQueue from './components/ReviewQueue'
import Roadmap from './components/Roadmap'
import TopBar from './components/TopBar'
import Workspace from './components/Workspace'
import { curriculum, locate } from './lib/curriculum'
import { challengeHref, go, lessonHref, useRoute, useTheme } from './lib/hooks'
import { useProgress } from './lib/progress'

export default function App() {
  const route = useRoute()
  const [theme, setTheme] = useTheme()
  const p = useProgress()

  useEffect(() => {
    if (route.name !== 'question') window.scrollTo(0, 0)
    if (route.name === 'home') document.title = 'PyLadder · Learn Python step by step'
  }, [route.name, route.name === 'track' ? route.id : ''])

  const loc = route.name === 'question' ? locate(route.id) : undefined
  const track = route.name === 'track' ? curriculum.tracks.find((t) => t.id === route.id) : undefined

  let page
  if (route.name === 'question' && loc) {
    page = <Workspace key={challengeHref(route)} loc={loc} progress={p} theme={theme} review={route.review} showCode={route.showCode} />
  }
  else if (route.name === 'track' && track) {
    const key = route.lesson ? lessonHref(route.lesson, route.from) : track.id
    const backHref = route.from && locate(route.from.id) ? challengeHref({ ...route.from, showCode: true }) : undefined
    page = <Roadmap key={key} track={track} progress={p} lesson={route.lesson} backHref={backHref} />
  } else if (route.name === 'home') page = <Home progress={p} tracks={curriculum.tracks} />
  else if (route.name === 'interview') page = <InterviewPractice theme={theme} />
  else if (route.name === 'review') page = <ReviewQueue progress={p} />
  else if (route.name === 'progress') page = <ProgressTransfer />
  else
    page = (
      <div className="empty-state">
        <h2>Page not found</h2>
        <p>It may have been renamed.</p>
        <button className="btn btn-primary" onClick={go.home}>Back to home</button>
      </div>
    )

  return (
    <div className="app">
      <TopBar theme={theme} onTheme={setTheme} loc={loc} roadmapTrack={track?.id} />
      {page}
    </div>
  )
}
