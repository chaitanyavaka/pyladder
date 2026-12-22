import type { ExecutionMetrics } from '../lib/executionMetrics'

function runtimeText(ms: number) {
  return ms < 1 ? '<1 ms' : ms < 1000 ? Math.round(ms) + ' ms' : (ms / 1000).toFixed(2) + ' s'
}

function memoryText(bytes?: number) {
  if (bytes === undefined) return 'Unavailable'
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KiB'
  return (bytes / (1024 * 1024)).toFixed(2) + ' MiB'
}

export default function ExecutionStats({ metrics, caseOnly = false }: { metrics?: ExecutionMetrics; caseOnly?: boolean }) {
  return (
    <section className="execution-stats" aria-label={caseOnly ? 'Test case measurements' : 'Submission measurements'}>
      {metrics ? (
        <>
          <dl>
            <div><dt>{caseOnly ? 'Case runtime' : 'Runtime'}</dt><dd>{runtimeText(metrics.runtimeMs)}</dd></div>
            <div><dt>Peak Python memory</dt><dd>{memoryText(metrics.peakPythonBytes)}</dd></div>
          </dl>
          {!caseOnly && <p>Runtime is summed across checks with memory tracing enabled. Peak memory measures Python allocations during those checks.</p>}
        </>
      ) : <p>Runtime and memory are unavailable for this submission.</p>}
    </section>
  )
}
