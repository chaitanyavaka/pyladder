import type { Question, TestCase } from '../types'
import { pyRepr } from './format'

export function formatSample(question: Question, test: TestCase) {
  switch (question.mode) {
    case 'stdout':
      return {
        inputLabel: 'Standard input',
        input: test.input || '(no input)',
        expectedLabel: 'Expected output',
        expected: test.output || '(no output)',
      }
    case 'function': {
      const argumentsText = (test.args ?? []).map(pyRepr).join('\n')
      return {
        inputLabel: 'Arguments in order',
        input: argumentsText || '(no arguments)',
        expectedLabel: 'Expected return value',
        expected: pyRepr(test.expected),
      }
    }
    case 'assert':
      return {
        inputLabel: 'Expected behavior',
        input: test.label ?? 'See the requirements in the problem description.',
      }
  }
}
