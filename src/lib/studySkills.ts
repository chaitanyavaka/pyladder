import { curriculum } from './curriculum'
import type { LessonAddress, Located } from '../types'

export interface StudyLesson extends LessonAddress {
  title: string
  trackTitle: string
}

interface IndexedLesson extends StudyLesson {
  order: number
  skills: Set<string>
}

export function skillKey(skill: string) {
  return skill.trim().toLowerCase().replace(/\s+/g, ' ')
}

// Match common names for skills that appear with different wording in challenges.
const reviewTopics: [string, RegExp][] = [
  ['foundations/variables/vars-input', /\bf-strings?\b|\binput\(\)/i],
  ['foundations/variables/type-conversion', /^(?:int|float|str)\([^)]*\)$/],
  ['foundations/loops/nested-loops', /^nested (?:for )?loops$/i],
  ['foundations/strings/string-methods', /\.(?:lower|upper|strip|split|join|startswith|replace)\(/],
  ['foundations/strings/checks-ascii', /\.(?:isalpha|isdigit|isalnum|isspace)\(|\b(?:ord|chr)\(/],
  ['foundations/dicts-sets/membership-and-frequencies', /\bset membership\b|\bmembership in a set\b|\bfrequency tables?\b/i],
  ['foundations/functions/lambda-sort', /\blambda\b.*\b(?:key|sort)\b|\bsorted\(.*\bkey=|\breverse=True\b/],
  ['foundations/recursion/base-recursive', /^base case$|^recursive calls?$/i],
  ['foundations/recursion/memoization', /\blru_cache\b|^memoization$/i],
  ['foundations/modules-stdlib/collections', /\b(?:Counter|defaultdict|deque)\b/],
  ['foundations/pythonic/pair-and-unpack-values', /\b(?:enumerate|zip)\(/],
  ['dsa/sorting/custom-keys', /\btuple keys?\b|\bstable sort\b/i],
  ['dsa/math-toolkit/prefix-sums', /\bprefix sums?\b/i],
  ['dsa/binary-search/find-a-sorted-position', /\bbisect_left\b|\bbisect_right\b|^binary search$/i],
  ['dsa/graphs/graph-bfs-shortest', /^breadth-first search(?: \(BFS\))?$|^BFS$/i],
  ['ai/numpy-basics/np-arrays', /\bnp\.(?:array|arange|linspace|ones|zeros)\b/],
  ['ai/numpy-basics/np-aggregation', /\bnp\.(?:argmax|argmin|cumsum)\b|^reduce over (?:an |each )?axis$/i],
  ['ai/numpy-basics/np-broadcasting', /\bnp\.(?:where|clip)\b|\bkeepdims\b|^broadcasting$/i],
  ['ai/numpy-basics/np-reshape', /\bnp\.(?:column_stack|hstack|vstack|transpose)\b/],
  ['ai/linear-algebra/la-vectors', /\bnp\.dot\b|^(?:numpy's )?dot product(?: operation)?$/i],
  ['ai/linear-algebra/la-norms', /\bnp\.linalg\.norm\b|^cosine similarity$|^L[12] norm$/i],
  ['ai/linear-algebra/la-matmul', /^matrix multiplication$/i],
  ['ai/stats-probability/st-center-spread', /\bnp\.(?:median|mean|percentile|std|var|average)\b/],
  ['ai/stats-probability/st-activations', /^(?:stable |row-wise )?softmax$|^sigmoid$/i],
  ['ai/stats-probability/st-entropy', /^(?:binary )?cross-entropy(?: loss)?$/i],
]

function addressKey({ trackId, moduleId, lessonId }: LessonAddress) {
  return [trackId, moduleId, lessonId].join('/')
}

const lessonsByAddress = new Map<string, IndexedLesson>()
const lessonsBySkill = new Map<string, IndexedLesson[]>()

for (const track of curriculum.tracks) {
  for (const module of track.modules) {
    for (const lesson of module.lessons) {
      const target: IndexedLesson = {
        trackId: track.id,
        moduleId: module.id,
        lessonId: lesson.id,
        title: lesson.title,
        trackTitle: track.title,
        order: lessonsByAddress.size,
        skills: new Set(Object.values(lesson.topics).flat().map(skillKey)),
      }
      lessonsByAddress.set(addressKey(target), target)
      for (const skill of target.skills) {
        const matches = lessonsBySkill.get(skill) ?? []
        matches.push(target)
        lessonsBySkill.set(skill, matches)
      }
    }
  }
}

export function challengeSkillLesson(loc: Located, skill: string): StudyLesson {
  const current = lessonsByAddress.get(addressKey({
    trackId: loc.track.id,
    moduleId: loc.module.id,
    lessonId: loc.lesson.id,
  }))!
  const name = skillKey(skill)
  if (current.skills.has(name)) return current

  const matches = lessonsBySkill.get(name) ?? []
  const exact = matches.find((lesson) =>
    lesson.order < current.order && lesson.trackId === current.trackId,
  ) ?? matches.find((lesson) => loc.track.requires.includes(lesson.trackId))
  if (exact) return exact

  // Names shared between subjects, such as "reduce" and "mask", need context.
  for (const [address, pattern] of reviewTopics) {
    if (!pattern.test(skill)) continue
    const review = lessonsByAddress.get(address)
    if (review && review.order < current.order) return review
  }
  return current
}
