import data from '../data/curriculum.json'
import type { Curriculum, Located, Track } from '../types'
import type { Progress } from './progress'

export const curriculum = data as unknown as Curriculum

/** Every question of every track, in climbing order, with its place. */
const located: Located[] = []
const byId = new Map<string, Located>()
const trackLists = new Map<string, Located[]>()

for (const track of curriculum.tracks) {
  const list: Located[] = []
  track.modules.forEach((module, moduleIndex) => {
    if (!module.lessons?.length) module.lessons = [{ id: 'all', title: module.title, learn: module.summary, topics: module.topics }]
    module.questions.forEach((question, indexInModule) => {
      let lessonIndex = module.lessons.findIndex((l) => l.id === question.topic)
      if (lessonIndex < 0) lessonIndex = 0
      const lesson = module.lessons[lessonIndex]
      const inLesson = module.questions.filter((q) => (q.topic ?? module.lessons[0].id) === lesson.id)
      const loc: Located = {
        track, module, lesson, question, index: list.length, moduleIndex, indexInModule,
        lessonIndex, indexInLesson: inLesson.indexOf(question), lessonSize: inLesson.length,
      }
      list.push(loc)
      located.push(loc)
      byId.set(question.id, loc)
    })
  })
  trackLists.set(track.id, list)
}

export const locate = (id: string) => byId.get(id)
export const trackQuestions = (trackId: string) => trackLists.get(trackId) ?? []
export const totalQuestions = located.length

export function trackSolvedCount(track: Track, p: Progress) {
  return trackQuestions(track.id).filter((l) => p.solved[l.question.id]).length
}

export function isTrackComplete(trackId: string, p: Progress) {
  const list = trackQuestions(trackId)
  return list.length > 0 && list.every((l) => p.solved[l.question.id])
}

/** Tracks listed in `requires` must be finished first. */
export function missingRequirements(track: Track, p: Progress): Track[] {
  return track.requires
    .filter((id) => !isTrackComplete(id, p))
    .map((id) => curriculum.tracks.find((t) => t.id === id)!)
    .filter(Boolean)
}

/** A question opens only when every question before it in its track is solved. */
export function isUnlocked(loc: Located, p: Progress) {
  if (missingRequirements(loc.track, p).length) return false
  const list = trackQuestions(loc.track.id)
  for (let i = 0; i < loc.index; i++) {
    if (!p.solved[list[i].question.id]) return false
  }
  return true
}

/** The first unsolved question of a track (where the learner is). */
export function frontier(trackId: string, p: Progress): Located | undefined {
  const list = trackQuestions(trackId)
  return list.find((l) => !p.solved[l.question.id]) ?? list[list.length - 1]
}

export function nextInTrack(loc: Located): Located | undefined {
  return trackQuestions(loc.track.id)[loc.index + 1]
}

export function prevInTrack(loc: Located): Located | undefined {
  return trackQuestions(loc.track.id)[loc.index - 1]
}

export const XP: Record<string, number> = { beginner: 10, easy: 20, medium: 35, hard: 50 }

export function xpOf(p: Progress) {
  return Object.keys(p.solved).reduce((sum, id) => sum + (XP[byId.get(id)?.question.difficulty ?? 'easy'] ?? 0), 0)
}

/** Level n needs 100 * n * (n + 1) / 2 XP: 100, 300, 600, ... */
export function levelOf(xp: number) {
  let level = 1
  while (xp >= (100 * level * (level + 1)) / 2) level++
  const prev = (100 * (level - 1) * level) / 2
  const next = (100 * level * (level + 1)) / 2
  return { level, into: xp - prev, span: next - prev }
}

/** Days in a row (ending today or yesterday) with at least one solve. */
export function streakOf(p: Progress) {
  const days = new Set(Object.values(p.solved).map((t) => new Date(t).toDateString()))
  const d = new Date()
  if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1)
  let n = 0
  while (days.has(d.toDateString())) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return { days: n, today: days.has(new Date().toDateString()) }
}

export function moduleSolved(m: { questions: { id: string }[] }, p: Progress) {
  return m.questions.filter((q) => p.solved[q.id]).length
}
