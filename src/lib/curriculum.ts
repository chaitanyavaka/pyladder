import data from '../data/curriculum.json'
import type { Curriculum, Located, Module, Track } from '../types'
import type { Progress } from './progress'

const generatedCurriculum = data as unknown as Curriculum

function normalizeModule(module: Module): Module {
  if (module.lessons?.length) return module
  // Keep loading older curriculum files created before topics were introduced.
  const lesson = { id: 'all', title: module.title, learn: module.summary, topics: module.topics }
  return { ...module, lessons: [lesson] }
}

export const curriculum: Curriculum = {
  tracks: generatedCurriculum.tracks.map((track) => ({
    ...track,
    modules: track.modules.map(normalizeModule),
  })),
}

function locateModuleQuestions(track: Track, module: Module, moduleIndex: number, firstIndex: number): Located[] {
  const lessonIndices = new Map(module.lessons.map((lesson, index) => [lesson.id, index]))
  const positions = module.questions.map((question) => lessonIndices.get(question.topic) ?? 0)
  const lessonSizes = Array<number>(module.lessons.length).fill(0)
  const nextInLesson = Array<number>(module.lessons.length).fill(0)

  for (const lessonIndex of positions) lessonSizes[lessonIndex]++

  return module.questions.map((question, indexInModule) => {
    const lessonIndex = positions[indexInModule]
    return {
      track,
      module,
      lesson: module.lessons[lessonIndex],
      question,
      index: firstIndex + indexInModule,
      moduleIndex,
      indexInModule,
      lessonIndex,
      indexInLesson: nextInLesson[lessonIndex]++,
      lessonSize: lessonSizes[lessonIndex],
    }
  })
}

const questionsById = new Map<string, Located>()
const questionsByTrack = new Map<string, Located[]>()
const tracksById = new Map(curriculum.tracks.map((track) => [track.id, track]))

for (const track of curriculum.tracks) {
  const questions: Located[] = []
  track.modules.forEach((module, moduleIndex) => {
    questions.push(...locateModuleQuestions(track, module, moduleIndex, questions.length))
  })
  questionsByTrack.set(track.id, questions)
  for (const location of questions) questionsById.set(location.question.id, location)
}

export const locate = (id: string) => questionsById.get(id)
export const trackQuestions = (trackId: string) => questionsByTrack.get(trackId) ?? []
export const totalQuestions = questionsById.size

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
    .map((id) => tracksById.get(id))
    .filter((requirement): requirement is Track => requirement !== undefined)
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
  return Object.keys(p.solved).reduce((sum, id) => sum + (XP[questionsById.get(id)?.question.difficulty ?? 'easy'] ?? 0), 0)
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
