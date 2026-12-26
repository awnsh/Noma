/**
 * Counts typing mistakes at the moment they are made, so the ones people fix
 * count too. No React and no browser calls: the page feeds it key presses.
 *
 * The text typed so far is lined up with the best matching beginning of the
 * passage (edit distance with swaps, free at the end, so an unfinished word is
 * not a pile of missing letters). A snapshot is taken when someone starts to
 * backspace. Whatever mistakes the deleting took away are counted as made and
 * fixed; the ones still in the text at the end are counted as made. Each
 * mistake therefore counts once, however often the word is reworked.
 */

/** How close together two neighbouring keys must go down to look like one clipped the other. A starting guess, not a known fact. */
export const CLIP_WINDOW_MS = 80

/** The longest pause that counts as fixing. Anything past it is someone thinking or looking away. */
export const PAUSE_CAP_MS = 2000

export const KINDS = ['extra', 'wrong', 'missed', 'swapped'] as const
export type Kind = (typeof KINDS)[number]
export type Counts = Record<Kind, number>

export interface Press {
  id: number
  code: string
  key: string
  down: number
  up: number | null
  /** How many letters were in the text when the key went down. */
  position: number
}

/** A backspace, kept for lab files. `after` is how many letter presses came before it. */
export interface Delete {
  after: number
  letters: number
  down: number
  up: number | null
}

export interface Mistake {
  kind: Kind
  /** Where in the passage it happened. */
  at: number
  /** The key presses behind it. A missed letter has none. */
  presses: Press[]
  fixed: boolean
  /** Extra only: looks like a finger caught the key beside the one it was pressing. */
  clipped: boolean
  /** Wrong only: the key touches the right one. */
  nextDoor: boolean
}

export type TypistType = 'clipper' | 'drifter' | 'light-touch' | 'racer' | 'clean-one'

export interface Result {
  counts: Counts
  total: number
  fixed: number
  /** Time spent on the fixed ones: from the last key before backspacing until the typing is back to where it was. */
  fixMs: number
  clipped: number
  nextDoor: number
  /** Letters, spaces and punctuation pressed, including ones deleted later. */
  letters: number
  /** 0 to 100. */
  accuracy: number
  wpm: number
  /** Null when there is not enough to go on. */
  type: TypistType | null
  mistakes: Mistake[]
}

/* ---- where the keys are ---- */

// [left edge, width] in key widths, row by row, on a standard staggered board.
const KEY_AT = new Map<string, { row: number; left: number; right: number }>()
const addRow = (row: number, left: number, codes: string[]) =>
  codes.forEach((code, i) => KEY_AT.set(code, { row, left: left + i, right: left + i + 1 }))
const letters = (s: string) => [...s].map((c) => `Key${c}`)
addRow(0, 0, ['Backquote', ...[...'1234567890'].map((n) => `Digit${n}`), 'Minus', 'Equal'])
addRow(1, 1.5, [...letters('QWERTYUIOP'), 'BracketLeft', 'BracketRight', 'Backslash'])
addRow(2, 1.75, [...letters('ASDFGHJKL'), 'Semicolon', 'Quote'])
addRow(3, 1.25, ['IntlBackslash', ...letters('ZXCVBNM'), 'Comma', 'Period', 'Slash'])
KEY_AT.set('Space', { row: 4, left: 3.75, right: 10 })

/** Whether two keys touch, by where they sit on the board rather than what they print. */
export function keysTouch(a: string, b: string): boolean {
  const p = KEY_AT.get(a)
  const q = KEY_AT.get(b)
  if (!p || !q || a === b) return false
  if (p.row === q.row) return p.left === q.right || q.left === p.right
  return Math.abs(p.row - q.row) === 1 && p.left < q.right && q.left < p.right
}

/** The key that prints `char` on a US board. */
function usCode(char: string): string | undefined {
  if (/[a-z]/.test(char)) return `Key${char.toUpperCase()}`
  if (/\d/.test(char)) return `Digit${char}`
  return { ' ': 'Space', ',': 'Comma', '.': 'Period', '-': 'Minus', '/': 'Slash', '?': 'Slash', ';': 'Semicolon' }[char]
}

/* ---- lining the typing up with the passage ---- */

// One mistake outweighs any number of matching letters; among equals, more matches wins.
const COST = 4096
// A swap has both letters right, only in the wrong order, so it earns both matches.
const SWAP = COST - 2

type Step =
  | { op: 'match' | 'wrong'; i: number; j: number }
  | { op: 'extra'; i: number; j: number }
  | { op: 'missed'; i: number; j: number }
  | { op: 'swapped'; i: number; j: number }

export interface View {
  /** One entry per passage letter reached so far. */
  letters: ('right' | 'wrong')[]
  /** Letters that should not be there, by the passage position they sit in front of. */
  extras: Map<number, string>
  /** The passage letter to type next. */
  next: number
  done: boolean
}

export class TypingRun {
  /** Every counted key press, in order. */
  readonly presses: Press[] = []
  readonly deletes: Delete[] = []
  readonly target: string
  private readonly goal: string
  private readonly layout?: ReadonlyMap<string, string>
  /** The presses whose letters are in the text now. */
  private text: Press[] = []
  /** rows[i][j]: the cheapest way to line up the first i typed letters with the first j of the passage. */
  private rows: Int32Array[]
  private fixedMistakes: Mistake[] = []
  /** What was wrong when the current stretch of backspacing began. */
  private snapshot: Mistake[] | null = null
  private broke = new Set<number>()
  /** The fix under way: where the typing had got to, how long it has taken, and the mistakes fixed before it. */
  private fixing: { goal: number; ms: number; before: number } | null = null
  private fixMs = 0
  private lastKey = 0

  /** `layout` maps letters to key codes, where the browser can say (navigator.keyboard). */
  constructor(target: string, layout?: ReadonlyMap<string, string>) {
    this.target = target
    this.goal = target.toLowerCase()
    this.layout = layout
    this.rows = [Int32Array.from({ length: target.length + 1 }, (_, j) => j * COST)]
  }

  get typed(): string {
    return this.text.map((p) => p.key).join('')
  }

  /** A key that makes a letter went down. Held-down repeats are ignored. */
  press(key: string, code: string, down: number, repeat = false) {
    if (repeat || [...key].length !== 1) return
    this.settle()
    this.tick(down)
    const press: Press = { id: this.presses.length, code, key, down, up: null, position: this.text.length }
    this.presses.push(press)
    this.text.push(press)
    this.addRow()
    if (this.fixing && this.end() >= this.fixing.goal) {
      this.fixMs += this.spent()
      this.fixing = null
    }
  }

  release(code: string, up: number) {
    if (code === 'Backspace') {
      const last = this.deletes.at(-1)
      if (last) last.up ??= up
      return
    }
    for (let i = this.presses.length - 1; i >= 0; i--) {
      if (this.presses[i].code !== code) continue
      if (this.presses[i].up === null) this.presses[i].up = up
      return
    }
  }

  /** Deletes one letter, or back to the start of the word. Holding the key keeps deleting. */
  backspace(word = false, down = 0, repeat = false) {
    if (!this.text.length) return
    this.snapshot ??= this.mistakesNow()
    this.fixing ??= { goal: this.end(), ms: 0, before: this.fixedMistakes.length }
    this.tick(down)
    this.broke.add(this.presses.length)
    let n = this.text.length - 1
    if (word) {
      while (n > 0 && this.text[n].key === ' ') n--
      while (n > 0 && this.text[n - 1].key !== ' ') n--
    }
    const gone = this.text.length - n
    const held = repeat ? this.deletes.at(-1) : undefined
    if (held) held.letters += gone
    else this.deletes.push({ after: this.presses.length, letters: gone, down, up: null })
    this.text.length = n
    this.rows.length = n + 1
  }

  /** How the text looks now, for colouring the passage. */
  view(): View {
    const out: View['letters'] = []
    const extras = new Map<number, string>()
    const steps = this.steps()
    for (const s of steps) {
      if (s.op === 'extra') extras.set(s.j, (extras.get(s.j) ?? '') + this.text[s.i].key)
      else if (s.op === 'swapped') out.push('wrong', 'wrong')
      else out.push(s.op === 'match' ? 'right' : 'wrong')
    }
    return { letters: out, extras, next: out.length, done: out.length === this.target.length && steps.at(-1)?.op === 'match' }
  }

  result(elapsedMs: number): Result {
    this.settle()
    const mistakes = [...this.fixedMistakes, ...this.mistakesNow()].map((m) => this.tag(m))
    const counts: Counts = { extra: 0, wrong: 0, missed: 0, swapped: 0 }
    for (const m of mistakes) counts[m.kind]++
    const pressed = this.presses.length
    const total = mistakes.length
    const accuracy = pressed ? Math.max(0, 100 * (1 - total / pressed)) : 0
    // time can run out halfway through a fix
    const over = (this.presses[0]?.down ?? 0) + elapsedMs
    const unfinished = this.spent() && this.spent() + this.gap(over)
    const right = this.steps().filter((s) => s.op === 'match').length
    return {
      counts,
      total,
      fixed: this.fixedMistakes.length,
      fixMs: Math.min(elapsedMs, this.fixMs + unfinished),
      clipped: mistakes.filter((m) => m.clipped).length,
      nextDoor: mistakes.filter((m) => m.nextDoor).length,
      letters: pressed,
      accuracy,
      wpm: elapsedMs > 0 ? Math.round(right / 5 / (elapsedMs / 60000)) : 0,
      type: typistType(counts, pressed, accuracy),
      mistakes,
    }
  }

  private gap(now: number) {
    return Math.min(PAUSE_CAP_MS, Math.max(0, now - this.lastKey))
  }

  private tick(now: number) {
    if (this.fixing) this.fixing.ms += this.gap(now)
    this.lastKey = Math.max(this.lastKey, now)
  }

  /** The time in the fix under way. Going back over text that was right is not a fix. */
  private spent() {
    return this.fixing && this.fixedMistakes.length > this.fixing.before ? this.fixing.ms : 0
  }

  /** A stretch of backspacing is over: the mistakes it took away were made and fixed. */
  private settle() {
    if (!this.snapshot) return
    const kept = this.mistakesNow().length
    this.fixedMistakes.push(...this.snapshot.slice(kept).map((m) => ({ ...m, fixed: true })))
    this.snapshot = null
  }

  private same(i: number, j: number) {
    // Capitals are not one of the four kinds: right key, right letter.
    return this.text[i].key.toLowerCase() === this.goal[j]
  }

  private isSwap(i: number, j: number) {
    return i > 0 && j > 0 && this.goal[j] !== this.goal[j - 1] && this.same(i, j - 1) && this.same(i - 1, j)
  }

  private addRow() {
    const i = this.text.length
    const up = this.rows[i - 1]
    const row = new Int32Array(this.goal.length + 1)
    row[0] = i * COST
    for (let j = 1; j <= this.goal.length; j++) {
      let best = Math.min(up[j], row[j - 1]) + COST
      best = Math.min(best, up[j - 1] + (this.same(i - 1, j - 1) ? -1 : COST))
      if (this.isSwap(i - 1, j - 1)) best = Math.min(best, this.rows[i - 2][j - 2] + SWAP)
      row[j] = best
    }
    this.rows.push(row)
  }

  /** Where in the passage the text ends. */
  private end(): number {
    const row = this.rows[this.text.length]
    // Equal scores differ only in calling a stray letter wrong or extra. Furthest means wrong.
    let j = 0
    for (let k = 1; k < row.length; k++) if (row[k] <= row[j]) j = k
    // Except at the very end of the text, where extra is the better guess for a key that
    // was hit again, or that looks clipped and isn't beside the letter due here.
    let i = this.text.length
    while (i > 1 && j > 0 && row[j - 1] === row[j] && this.text[i - 1].code === this.text[i - 2].code) {
      i--
      j--
    }
    if (i === this.text.length && i > 0 && j > 0 && row[j - 1] === row[j] && !this.same(i - 1, j - 1)) {
      const last = this.text[i - 1]
      const due = this.codeFor(this.goal[j - 1])
      if (this.looksClipped(last) && !(due && keysTouch(last.code, due))) return j - 1
    }
    return j
  }

  private steps(): Step[] {
    const steps: Step[] = []
    let i = this.text.length
    let j = this.end()
    while (i > 0 || j > 0) {
      const here = this.rows[i][j]
      // Missed and extra come first so that in a double letter it is the second
      // one that is missed or extra, which is the one people go back to.
      if (j > 0 && here === this.rows[i][j - 1] + COST) steps.push({ op: 'missed', i, j: --j })
      else if (i > 0 && here === this.rows[i - 1][j] + COST) steps.push({ op: 'extra', i: --i, j })
      else if (this.same(i - 1, j - 1) && here === this.rows[i - 1][j - 1] - 1) steps.push({ op: 'match', i: --i, j: --j })
      else if (this.isSwap(i - 1, j - 1) && here === this.rows[i - 2][j - 2] + SWAP) {
        i -= 2
        j -= 2
        steps.push({ op: 'swapped', i, j })
      } else steps.push({ op: 'wrong', i: --i, j: --j })
    }
    return steps.reverse()
  }

  private mistakesNow(): Mistake[] {
    const out: Mistake[] = []
    for (const s of this.steps()) {
      if (s.op === 'match') continue
      const presses = s.op === 'missed' ? [] : this.text.slice(s.i, s.i + (s.op === 'swapped' ? 2 : 1))
      out.push({ kind: s.op, at: s.j, presses, fixed: false, clipped: false, nextDoor: false })
    }
    return out
  }

  private tag(m: Mistake): Mistake {
    if (m.kind === 'extra') return { ...m, clipped: this.looksClipped(m.presses[0]) }
    if (m.kind === 'wrong') {
      const due = this.codeFor(this.goal[m.at])
      return { ...m, nextDoor: !!due && keysTouch(m.presses[0].code, due) }
    }
    return m
  }

  private looksClipped(p: Press): boolean {
    const near = (q: Press | undefined) => !!q && keysTouch(p.code, q.code) && Math.abs(p.down - q.down) <= CLIP_WINDOW_MS
    // A backspace in between means the two were not one movement.
    return (!this.broke.has(p.id) && near(this.presses[p.id - 1])) || (!this.broke.has(p.id + 1) && near(this.presses[p.id + 1]))
  }

  /** Which key prints `char` on this person's layout. */
  private codeFor(char: string): string | undefined {
    const known = this.layout?.get(char) ?? this.presses.find((p) => p.key.toLowerCase() === char)?.code
    if (known) return known
    // Not seen yet: fall back to the US board, unless the presses show it isn't one.
    const isUS = this.presses.every((p) => {
      const code = usCode(p.key.toLowerCase())
      return !code || code === p.code
    })
    return isUS ? usCode(char) : undefined
  }
}

/* ---- the typist types ---- */

const TYPE_FOR: Record<Kind, TypistType> = { extra: 'clipper', wrong: 'drifter', missed: 'light-touch', swapped: 'racer' }

/** The kind with the largest share. */
export function topKind(counts: Counts): Kind {
  return KINDS.reduce((top, k) => (counts[k] > counts[top] ? k : top))
}

export function typistType(counts: Counts, pressed: number, accuracy: number): TypistType | null {
  if (pressed < 100) return null
  const total = KINDS.reduce((n, k) => n + counts[k], 0)
  if (total < 5) return accuracy >= 97 ? 'clean-one' : null
  return TYPE_FOR[topKind(counts)]
}
