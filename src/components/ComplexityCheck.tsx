import { useId, useState } from 'react'
import type { Complexity } from '../types'

function displayOptions(options: Complexity['time'], offset: number) {
  return [...options.slice(offset), ...options.slice(0, offset)]
}

export default function ComplexityCheck({ id, complexity }: { id: string; complexity: Complexity }) {
  const fieldId = useId()
  const [time, setTime] = useState('')
  const [space, setSpace] = useState('')
  const [score, setScore] = useState<number | null>(null)
  const offset = [...id].reduce((sum, character) => sum + character.charCodeAt(0), 0) % 3

  return (
    <form className="complexity-check" aria-label="Complexity checks" onSubmit={(event) => {
      event.preventDefault()
      if (!time || !space) return
      setScore(Number(time === complexity.time[0]) + Number(space === complexity.space[0]))
    }}>
      <h3>Complexity checks</h3>
      <p>Choose the tightest listed bounds for the reference approach. Use worst-case bounds unless specified.</p>
      <p>{complexity.variables}</p>
      <div className="complexity-options">
        <div className="complexity-option">
          <label htmlFor={fieldId + '-time'}>Time complexity</label>
          <select id={fieldId + '-time'} value={time} onChange={(event) => { setTime(event.target.value); setScore(null) }}>
            <option value="" disabled>Choose a bound</option>
            {displayOptions(complexity.time, offset).map((option) => <option key={option}>{option}</option>)}
          </select>
        </div>
        <div className="complexity-option">
          <label htmlFor={fieldId + '-space'}>Extra space complexity</label>
          <select id={fieldId + '-space'} value={space} onChange={(event) => { setSpace(event.target.value); setScore(null) }}>
            <option value="" disabled>Choose a bound</option>
            {displayOptions(complexity.space, (offset + 1) % 3).map((option) => <option key={option}>{option}</option>)}
          </select>
        </div>
      </div>
      <button className="btn btn-secondary" type="submit" disabled={!time || !space}>Check complexity</button>
      {score !== null && (
        <div className="complexity-feedback" role="status">
          <p><strong>{score} of 2 correct.</strong> Time {complexity.time[0]} · Extra space {complexity.space[0]}</p>
          <p>{complexity.explanation}</p>
        </div>
      )}
    </form>
  )
}
