export type Difficulty = 'beginner' | 'easy' | 'medium' | 'hard'
export type Mode = 'stdout' | 'function' | 'assert'

export interface Topics {
  syntax?: string[]
  math?: string[]
  concepts?: string[]
}

export interface TestCase {
  input?: string
  output?: string
  args?: unknown[]
  before?: unknown[]
  stress?: boolean
  fixture?: string
  expected?: unknown
  code?: string
  label?: string
  hidden?: boolean
  explain?: string
}

export interface Complexity {
  time: [string, string, string]
  space: [string, string, string]
  variables: string
  explanation: string
}

export interface Question {
  id: string
  title: string
  difficulty: Difficulty
  mode: Mode
  statement: string
  debrief?: string
  complexity?: Complexity
  topics: Topics
  starter: string
  solution: string
  hints: string[]
  tests: TestCase[]
  function?: string
  compare?: string
  setup?: string
  providedNode?: 'ListNode' | 'TreeNode'
  packages?: string[]
  practice?: { name: string; url: string }[]
  topic: string
}

export interface LessonAddress {
  trackId: string
  moduleId: string
  lessonId: string
}

export interface Lesson {
  id: string
  title: string
  learn: string
  example?: string
  topics: Topics
}

export interface Module {
  id: string
  title: string
  summary: string
  topics: Topics
  lessons: Lesson[]
  questions: Question[]
}

export interface Track {
  id: string
  title: string
  tagline: string
  requires: string[]
  modules: Module[]
}

export interface Curriculum {
  tracks: Track[]
}

export interface TestResult {
  runtimeMs?: number
  peakPythonBytes?: number
  passed: boolean
  input: string
  expected: string
  got: string | null
  stdout: string | null
  error: string | null
}

export interface RunReport {
  results: TestResult[]
  syntaxError: string | null
  timedOut?: boolean
  crashed?: string
}

/** A question with its place in the path. */
export interface Located {
  track: Track
  module: Module
  lesson: Lesson
  question: Question
  /** index inside its track's flat list */
  index: number
  moduleIndex: number
  indexInModule: number
  lessonIndex: number
  /** position inside its lesson */
  indexInLesson: number
  lessonSize: number
}
