/* Pyodide is loaded with a dynamic import in a module worker. */
const PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/'
const AUTOLOAD_PACKAGES = new Set([
  'numpy',
  'pandas',
  'scipy',
  'matplotlib',
  'regex',
  'sympy',
  'networkx',
])
const loadedPackages = new Set()

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error)
}

async function startPython() {
  const { loadPyodide } = await import(PYODIDE_URL + 'pyodide.mjs')
  const python = await loadPyodide({ indexURL: PYODIDE_URL })

  const harnessUrl = new URL('harness.py', self.location.href)
  harnessUrl.search = self.location.search
  const response = await fetch(harnessUrl)
  if (!response.ok) throw new Error('Could not load the test harness (HTTP ' + response.status + ').')

  python.FS.writeFile('/home/pyodide/harness.py', await response.text())
  python.runPython('import sys; sys.path.insert(0, "/home/pyodide")')
  const harness = python.pyimport('harness')
  const importFinder = python.pyimport('pyodide.code')
  const version = python.runPython('import sys; sys.version.split()[0]')

  self.postMessage({ type: 'ready', python: version })
  return { python, harness, importFinder }
}

const runtimePromise = startPython().catch((error) => {
  self.postMessage({ type: 'load-error', error: errorMessage(error) })
  return null
})

function findPackages(importFinder, code) {
  let imports
  try {
    imports = importFinder.find_imports(code)
    return imports.toJs().filter((name) => AUTOLOAD_PACKAGES.has(name))
  } catch {
    // The harness reports syntax errors with line numbers.
    return []
  } finally {
    imports?.destroy()
  }
}

async function ensurePackages(python, packages, id) {
  const missingPackages = [...packages].filter((name) => !loadedPackages.has(name))
  if (!missingPackages.length) return

  self.postMessage({ type: 'status', id, text: 'Loading ' + missingPackages.join(', ') + '…' })
  await python.loadPackage(missingPackages)
  missingPackages.forEach((name) => loadedPackages.add(name))
}

self.onmessage = async ({ data: request }) => {
  const runtime = await runtimePromise
  if (!runtime) return

  const { id, kind, code, packages } = request
  const { python, harness, importFinder } = runtime

  try {
    await ensurePackages(python, new Set([...packages, ...findPackages(importFinder, code)]), id)
    self.postMessage({ type: 'started', id })

    if (kind === 'tests') {
      const result = JSON.parse(harness.run_job(JSON.stringify(request.job)))
      self.postMessage({ type: 'test-result', id, result })
    } else {
      const result = JSON.parse(harness.run_playground(code, request.stdin, request.providedNode ?? null))
      self.postMessage({ type: 'playground-result', id, result })
    }
  } catch (error) {
    self.postMessage({ type: 'error', id, error: errorMessage(error) })
  }
}
