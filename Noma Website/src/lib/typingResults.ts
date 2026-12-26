import type { KeyboardId } from '../data/typingTest'
import type { Counts, Result, TypistType } from './typingMistakes'

/** Past typing test results, on this device only. Counts, never the text typed. */
export interface SavedResult {
  /** Goes up by one each time the person changes keyboard. */
  round: number
  keyboard: KeyboardId
  type: TypistType
  counts: Counts
  letters: number
  wpm: number
}

const STORE_KEY = 'noma-typing-results'
const KEEP = 20

export function readResults(): SavedResult[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(STORE_KEY) ?? '[]')
    if (!Array.isArray(list)) return []
    return list.filter((r): r is SavedResult => !!r?.counts && r.letters > 0 && typeof r.round === 'number')
  } catch {
    return []
  }
}

export function saveResult(result: SavedResult) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify([...readResults(), result].slice(-KEEP)))
  } catch {
    // blocked or full: the result still shows, it just isn't kept
  }
}

export function clearResults() {
  try {
    localStorage.removeItem(STORE_KEY)
  } catch {
    // nothing was kept
  }
}

export const per100 = (count: number, letters: number) => (100 * count) / letters

/** Weekdays in a year, less two weeks off. */
export const WORKDAYS = 250

/** Hours a year spent fixing mistakes, if every hour of typing went like the test. */
export const hoursAYear = (fixMs: number, elapsedMs: number, hoursADay: number) =>
  elapsedMs > 0 ? (fixMs / elapsedMs) * hoursADay * WORKDAYS : 0

export function mistakesLine({ total, fixed }: Pick<Result, 'total' | 'fixed'>) {
  if (total === 0) return 'You made no mistakes.'
  const made = `You made ${total} ${total === 1 ? 'mistake' : 'mistakes'}`
  if (total === 1) return fixed ? `${made} and fixed it.` : `${made} and left it in.`
  return `${made} and fixed ${fixed === total ? 'all' : fixed} of them.`
}
