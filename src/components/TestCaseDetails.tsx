import type { Mode, TestResult } from '../types'

interface TestCaseDetailsProps {
  mode: Mode
  result: TestResult
  hidden: boolean
}

export default function TestCaseDetails({ mode, result, hidden }: TestCaseDetailsProps) {
  if (hidden) {
    return (
      <div className="case-detail">
        <p className="muted">
          {result.passed
            ? 'This hidden test passed.'
            : 'This hidden test failed. Check how your code handles edge cases such as an empty input, duplicates, zero or negative values.'}
        </p>
        {result.error && !result.passed && <pre className="err">{result.error.trimEnd().split('\n').pop()}</pre>}
      </div>
    )
  }

  const inputLabel = { stdout: 'Input', function: 'Function call', assert: 'Check' }[mode]

  return (
    <div className="case-detail">
      <span className="io-label">{inputLabel}</span>
      <pre>{result.input || '(no input)'}</pre>
      {result.error ? (
        <>
          <span className="io-label err-label">Error</span>
          <pre className="err">{result.error}</pre>
        </>
      ) : mode === 'assert' ? (
        <pre className="ok">Check passed</pre>
      ) : (
        <div className="compare">
          <div>
            <span className="io-label">{mode === 'function' ? 'Your return value' : 'Your output'}</span>
            <pre className={result.passed ? 'ok' : 'bad'}>{result.got === '' ? '(nothing printed)' : result.got}</pre>
          </div>
          <div>
            <span className="io-label">Expected</span>
            <pre>{result.expected}</pre>
          </div>
        </div>
      )}
      {result.stdout && (
        <>
          <span className="io-label">Printed</span>
          <pre>{result.stdout}</pre>
        </>
      )}
    </div>
  )
}
