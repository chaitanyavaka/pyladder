import { useEffect, useState } from 'react'
import { isUnlocked, locate } from '../lib/curriculum'
import { challengeHref } from '../lib/hooks'
import { firstReviewDelay, type Progress } from '../lib/progress'
import type { Located } from '../types'
import { ChevronRight } from './Icons'

interface ReviewItem {
  loc: Located
  due: number
  solved: boolean
}

const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })

function reviewItems(progress: Progress): ReviewItem[] {
  const scheduled = { ...progress.reviewDue }
  // Include earlier solves that took at least two retries.
  for (const [id, solvedAt] of Object.entries(progress.solved)) {
    if (progress.failedSubmits[id] === undefined && (progress.attempts[id] ?? 0) >= 3) {
      scheduled[id] ??= solvedAt + firstReviewDelay
    }
  }
  return Object.entries(scheduled).flatMap(([id, due]) => {
    const loc = locate(id)
    return loc && isUnlocked(loc, progress) ? [{ loc, due, solved: Boolean(progress.solved[id]) }] : []
  }).sort((a, b) => a.due - b.due)
}

function ReviewList({ title, items, ready }: { title: string; items: ReviewItem[]; ready: boolean }) {
  if (!items.length) return null
  return (
    <section className="study-card">
      <h2>{title} <span className="muted">({items.length})</span></h2>
      <ul className="review-list">
        {items.map(({ loc, due, solved }) => (
          <li key={loc.question.id}>
            <div>
              <h3>{loc.question.title}</h3>
              <p>{loc.track.title} · {loc.lesson.title}</p>
              <p>{ready ? 'Due' : 'Next review'} <time dateTime={new Date(due).toISOString()}>{date.format(due)}</time></p>
            </div>
            <a
              className={ready ? 'btn btn-primary' : 'btn btn-secondary'}
              href={challengeHref({ id: loc.question.id, review: solved, showCode: true })}
            >
              {solved ? 'Practice again' : 'Continue draft'} <ChevronRight size={14} />
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function ReviewQueue({ progress }: { progress: Progress }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    document.title = 'Review queue · PyLadder'
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  const items = reviewItems(progress)
  const ready = items.filter((item) => item.due <= now)
  const upcoming = items.filter((item) => item.due > now)

  return (
    <main className="study-page">
      <header>
        <h1>Review queue</h1>
        <p>After two unsuccessful submissions, a challenge comes up for review in three days. A successful review schedules another round in a week.</p>
      </header>
      {!items.length ? (
        <section className="study-card">
          <h2>No challenges to review</h2>
          <p>As you practice, challenges that take a few tries will appear here.</p>
          <a className="btn btn-primary" href="#/">Back to home</a>
        </section>
      ) : (
        <>
          {!ready.length && <p className="review-notice">You’re caught up. You can still practice an upcoming review early.</p>}
          <ReviewList title="Ready to review" items={ready} ready />
          <ReviewList title="Upcoming" items={upcoming} ready={false} />
        </>
      )}
    </main>
  )
}
