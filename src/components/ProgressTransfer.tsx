import { useEffect, useState } from 'react'
import { exportProgress, importProgress, readBackup } from '../lib/progressBackup'

export default function ProgressTransfer() {
  const [backup, setBackup] = useState<ReturnType<typeof readBackup> | null>(null)
  const [replaceDrafts, setReplaceDrafts] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [reading, setReading] = useState(false)

  useEffect(() => {
    document.title = 'Progress transfer · PyLadder'
  }, [])

  function download() {
    const blob = new Blob([exportProgress()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'pyladder-progress-' + new Date().toISOString().slice(0, 10) + '.json'
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function select(file: File) {
    setStatus('')
    setError('')
    setBackup(null)
    setReplaceDrafts(false)
    setReading(true)
    try {
      setBackup(readBackup(await file.text()))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The file could not be read.')
    } finally {
      setReading(false)
    }
  }

  function restore() {
    if (!backup) return
    setError('')
    try {
      const { addedDrafts, keptDrafts } = importProgress(backup, replaceDrafts)
      setBackup(null)
      const imported = addedDrafts === 1 ? '1 draft' : addedDrafts + ' drafts'
      const kept = keptDrafts === 1 ? '1 existing draft' : keptDrafts + ' existing drafts'
      setStatus('Progress merged. Imported ' + imported + ' and kept ' + kept + '.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The backup could not be imported.')
    }
  }

  return (
    <main className="study-page">
      <header>
        <h1>Progress transfer</h1>
        <p>Move your solved challenges, drafts and review queue between devices using a backup file.</p>
      </header>

      <section className="study-card">
        <h2>Export progress</h2>
        <p>Download a backup from this browser, then open the file on your other device.</p>
        <button className="btn btn-primary" onClick={download}>Download backup</button>
      </section>

      <section className="study-card">
        <h2>Import progress</h2>
        <p>Importing combines solved challenges and review dates from both devices. When a draft exists on both devices, this browser’s copy is kept by default.</p>
        <label className="backup-input">
          Choose a PyLadder backup file
          <input
            type="file"
            accept=".json,application/json"
            disabled={reading}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0]
              event.currentTarget.value = ''
              if (file) void select(file)
            }}
          />
        </label>
        {backup && (
          <div className="backup-confirm">
            <p>Ready to import {Object.keys(backup.progress.solved).length} solved challenges and {backup.drafts.length} drafts.</p>
            <label className="backup-option">
              <input type="checkbox" checked={replaceDrafts} onChange={(event) => setReplaceDrafts(event.target.checked)} />
              Use the backup’s draft when the same challenge has a draft on both devices
            </label>
            <button className="btn btn-primary" onClick={restore}>Import backup</button>
          </div>
        )}
        {status && <p role="status">{status}</p>}
        {error && <p className="backup-error" role="alert">{error}</p>}
      </section>
    </main>
  )
}
