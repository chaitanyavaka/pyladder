import { curriculum, locate } from './curriculum'
import { progress, savedCode, type Progress, type SavedDraft } from './progress'

const format = 'pyladder-progress'
const version = 1

interface Backup {
  format: typeof format
  version: typeof version
  progress: Progress
  drafts: SavedDraft[]
}

export function exportProgress(): string {
  const drafts: SavedDraft[] = []
  for (const track of curriculum.tracks) {
    for (const module of track.modules) {
      for (const { id } of module.questions) {
        for (const review of [false, true]) {
          const code = savedCode.get(id, review)
          if (code !== null) drafts.push({ id, review, code })
        }
      }
    }
  }
  const backup: Backup = { format, version, progress: progress.get(), drafts }
  return JSON.stringify(backup, null, 2)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function invalidBackup(): never {
  throw new Error('Choose a valid PyLadder progress backup.')
}

function readCounts(value: unknown, min: number, max = Number.MAX_SAFE_INTEGER) {
  if (!isRecord(value)) invalidBackup()
  const known: [string, number][] = []
  for (const [id, count] of Object.entries(value)) {
    if (typeof count !== 'number' || !Number.isSafeInteger(count) || count < min || count > max) invalidBackup()
    if (locate(id)) known.push([id, count])
  }
  return Object.fromEntries(known)
}

export function readBackup(text: string): Backup {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    invalidBackup()
  }
  if (!isRecord(data) || data.format !== format) invalidBackup()
  if (data.version !== version) throw new Error('This backup version is unsupported.')
  if (!isRecord(data.progress) || !Array.isArray(data.drafts)) invalidBackup()

  const { solved, attempts, failedSubmits, hintsShown, reviewDue, last } = data.progress
  const drafts: SavedDraft[] = []
  const seen = new Set<string>()
  for (const draft of data.drafts) {
    if (!isRecord(draft) || typeof draft.id !== 'string' || typeof draft.review !== 'boolean' || typeof draft.code !== 'string') {
      invalidBackup()
    }
    const key = JSON.stringify([draft.id, draft.review])
    if (seen.has(key)) invalidBackup()
    seen.add(key)
    if (locate(draft.id)) drafts.push({ id: draft.id, review: draft.review, code: draft.code })
  }
  if (last !== undefined && typeof last !== 'string') invalidBackup()
  return {
    format,
    version,
    progress: {
      solved: readCounts(solved, 1, 8.64e15),
      attempts: readCounts(attempts, 0),
      failedSubmits: readCounts(failedSubmits, 0),
      hintsShown: readCounts(hintsShown, 0),
      reviewDue: readCounts(reviewDue, 1, 8.64e15),
      last: last && locate(last) ? last : undefined,
    },
    drafts,
  }
}

function mergeCounts(
  local: Record<string, number>,
  incoming: Record<string, number>,
  choose: (a: number, b: number) => number,
) {
  const merged = { ...local }
  for (const [id, count] of Object.entries(incoming)) {
    merged[id] = merged[id] === undefined ? count : choose(merged[id], count)
  }
  return merged
}

export function importProgress(backup: Backup, replaceDrafts: boolean) {
  const local = progress.get()
  const incoming = backup.progress
  const drafts = backup.drafts.filter(({ id, review }) => replaceDrafts || savedCode.get(id, review) === null)
  progress.restore({
    solved: mergeCounts(local.solved, incoming.solved, Math.min),
    attempts: mergeCounts(local.attempts, incoming.attempts, Math.max),
    failedSubmits: mergeCounts(local.failedSubmits, incoming.failedSubmits, Math.max),
    hintsShown: mergeCounts(local.hintsShown, incoming.hintsShown, Math.max),
    reviewDue: mergeCounts(local.reviewDue, incoming.reviewDue, Math.max),
    last: local.last ?? incoming.last,
  }, drafts)
  return { addedDrafts: drafts.length, keptDrafts: backup.drafts.length - drafts.length }
}
