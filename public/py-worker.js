/* Runs Python (Pyodide) off the main thread so the page never freezes.
 * The page kills and restarts this worker if code runs too long.
 * Loaded as a module worker: new Worker(url, { type: 'module' }). */
const PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/'

let pyodide = null
const loadedPackages = new Set()

const ready = (async () => {
  const { loadPyodide } = await import(PYODIDE_URL + 'pyodide.mjs')
  pyodide = await loadPyodide({ indexURL: PYODIDE_URL })
  const harness = await (await fetch(new URL('harness.py', self.location.href))).text()
  pyodide.FS.writeFile('/home/pyodide/harness.py', harness)
  pyodide.runPython('import sys; sys.path.insert(0, "/home/pyodide"); import harness')
  const version = pyodide.runPython('import sys; sys.version.split()[0]')
  self.postMessage({ type: 'ready', python: version })
})().catch((err) => {
  self.postMessage({ type: 'load-error', error: String(err && err.message ? err.message : err) })
})

async function ensurePackages(packages, id) {
  const missing = (packages || []).filter((p) => !loadedPackages.has(p))
  if (!missing.length) return
  self.postMessage({ type: 'status', id, text: `Loading ${missing.join(', ')}…` })
  await pyodide.loadPackage(missing)
  missing.forEach((p) => loadedPackages.add(p))
}

self.onmessage = async (event) => {
  const msg = event.data
  await ready
  if (!pyodide) return
  try {
    // Also load packages the learner imports themselves (e.g. numpy).
    let imports = []
    try {
      imports = pyodide.pyimport('pyodide.code').find_imports(msg.code).toJs()
    } catch {
      imports = [] // syntax errors are reported by the harness
    }
    const known = ['numpy', 'pandas', 'scipy', 'matplotlib', 'regex', 'sympy', 'networkx']
    const wanted = new Set([...(msg.packages || []), ...imports.filter((m) => known.includes(m))])
    await ensurePackages([...wanted], msg.id)

    self.postMessage({ type: 'started', id: msg.id })
    const harness = pyodide.pyimport('harness')
    let out
    if (msg.kind === 'tests') {
      out = harness.run_job(JSON.stringify(msg.job))
    } else {
      out = harness.run_playground(msg.code, msg.stdin || '')
    }
    self.postMessage({ type: 'result', id: msg.id, result: JSON.parse(out) })
  } catch (err) {
    self.postMessage({ type: 'error', id: msg.id, error: String(err && err.message ? err.message : err) })
  }
}
